import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { domainName, extension } = await req.json();
    console.log('Analyzing domain:', domainName, extension);

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Check if analysis already exists
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const fullDomain = `${domainName}${extension}`;
    
    const { data: existingAnalysis } = await supabase
      .from('ai_analysis')
      .select('*')
      .eq('domain_name', fullDomain)
      .single();

    if (existingAnalysis) {
      console.log('Returning cached analysis for:', fullDomain);
      return new Response(
        JSON.stringify({ analysis: existingAnalysis }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Call Lovable AI for analysis
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `You are a domain analysis expert. Analyze domains for their business potential. Return ONLY a JSON object with these exact fields:
{
  "brandability_score": <number 1-100>,
  "memorability_score": <number 1-100>,
  "seo_score": <number 1-100>,
  "market_value_score": <number 1-100>,
  "analysis_summary": "<brief 2-3 sentence summary>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>"],
  "recommended_use": "<single industry/use case>"
}`
          },
          {
            role: 'user',
            content: `Analyze this domain: ${fullDomain}\n\nConsider:\n- Brand potential and memorability\n- SEO value of keywords\n- Extension appropriateness (${extension})\n- Target market fit\n- Pronunciation and spelling ease`
          }
        ],
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI analysis failed: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error('No analysis content received');
    }

    console.log('AI response content:', content);

    // Parse JSON from content
    let analysisData;
    try {
      // Remove markdown code blocks if present
      const jsonContent = content.replace(/```json\n?|\n?```/g, '').trim();
      analysisData = JSON.parse(jsonContent);
    } catch (parseError) {
      console.error('JSON parse error:', parseError, 'Content:', content);
      throw new Error('Failed to parse AI response');
    }

    // Store in database
    const { data: savedAnalysis, error: dbError } = await supabase
      .from('ai_analysis')
      .insert({
        domain_name: fullDomain,
        brandability_score: analysisData.brandability_score,
        memorability_score: analysisData.memorability_score,
        seo_score: analysisData.seo_score,
        market_value_score: analysisData.market_value_score,
        analysis_summary: analysisData.analysis_summary,
        full_analysis: analysisData,
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database error:', dbError);
      throw dbError;
    }

    console.log('Analysis saved successfully');

    return new Response(
      JSON.stringify({ analysis: savedAnalysis }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-domain function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
