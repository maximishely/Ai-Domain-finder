import { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Star, Copy, Sparkles, TrendingUp, Eye, Award } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "./ui/badge";

interface DomainCardProps {
  domain: string;
  extension: string;
  analysis?: {
    brandability_score: number;
    memorability_score: number;
    seo_score: number;
    market_value_score: number;
    analysis_summary: string;
    full_analysis: any;
  };
  isFavorite?: boolean;
  onFavoriteToggle?: () => void;
}

export const DomainCard = ({
  domain,
  extension,
  analysis,
  isFavorite,
  onFavoriteToggle,
}: DomainCardProps) => {
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState(analysis);

  const fullDomain = `${domain}${extension}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(fullDomain);
    toast({ title: "Copied to clipboard!", description: fullDomain });
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-domain", {
        body: { domainName: domain, extension },
      });

      if (error) throw error;

      setCurrentAnalysis(data.analysis);
      toast({ title: "Analysis complete!", description: "AI insights generated successfully" });
    } catch (error) {
      console.error("Analysis error:", error);
      toast({
        title: "Analysis failed",
        description: "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFavorite = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      if (isFavorite) {
        await supabase
          .from("favorites")
          .delete()
          .eq("user_id", user.id)
          .eq("domain_name", fullDomain);
        toast({ title: "Removed from favorites" });
      } else {
        await supabase.from("favorites").insert({
          user_id: user.id,
          domain_name: fullDomain,
          extension,
          ai_score: currentAnalysis?.market_value_score || 0,
        });
        toast({ title: "Added to favorites!" });
      }
      onFavoriteToggle?.();
    } catch (error) {
      console.error("Favorite error:", error);
      toast({
        title: "Failed to update favorites",
        variant: "destructive",
      });
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 60) return "text-blue-500";
    if (score >= 40) return "text-yellow-500";
    return "text-orange-500";
  };

  return (
    <Card className="p-6 hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-card to-card/50 border-2">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-2xl font-bold mb-1 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            {fullDomain}
          </h3>
          <Badge variant="secondary" className="text-xs">
            {extension}
          </Badge>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={handleCopy}>
            <Copy className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleFavorite}
            className={isFavorite ? "text-yellow-500" : ""}
          >
            <Star className={`w-4 h-4 ${isFavorite ? "fill-current" : ""}`} />
          </Button>
        </div>
      </div>

      {currentAnalysis ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <Sparkles className="w-5 h-5 mx-auto mb-1 text-primary" />
              <div className={`text-2xl font-bold ${getScoreColor(currentAnalysis.brandability_score)}`}>
                {currentAnalysis.brandability_score}
              </div>
              <div className="text-xs text-muted-foreground">Brandability</div>
            </div>
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <Eye className="w-5 h-5 mx-auto mb-1 text-secondary" />
              <div className={`text-2xl font-bold ${getScoreColor(currentAnalysis.memorability_score)}`}>
                {currentAnalysis.memorability_score}
              </div>
              <div className="text-xs text-muted-foreground">Memorable</div>
            </div>
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <TrendingUp className="w-5 h-5 mx-auto mb-1 text-accent" />
              <div className={`text-2xl font-bold ${getScoreColor(currentAnalysis.seo_score)}`}>
                {currentAnalysis.seo_score}
              </div>
              <div className="text-xs text-muted-foreground">SEO Value</div>
            </div>
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <Award className="w-5 h-5 mx-auto mb-1 text-primary" />
              <div className={`text-2xl font-bold ${getScoreColor(currentAnalysis.market_value_score)}`}>
                {currentAnalysis.market_value_score}
              </div>
              <div className="text-xs text-muted-foreground">Market Value</div>
            </div>
          </div>

          <div className="bg-muted/30 p-4 rounded-lg">
            <p className="text-sm leading-relaxed">{currentAnalysis.analysis_summary}</p>
          </div>

          {currentAnalysis.full_analysis?.strengths && (
            <div>
              <h4 className="text-sm font-semibold mb-2 text-green-600 dark:text-green-400">Strengths:</h4>
              <ul className="text-sm space-y-1">
                {currentAnalysis.full_analysis.strengths.map((strength: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-green-500 mt-0.5">✓</span>
                    <span>{strength}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {currentAnalysis.full_analysis?.recommended_use && (
            <div className="pt-2 border-t">
              <span className="text-xs font-semibold text-muted-foreground">Best for: </span>
              <span className="text-sm">{currentAnalysis.full_analysis.recommended_use}</span>
            </div>
          )}
        </div>
      ) : (
        <Button
          onClick={handleAnalyze}
          disabled={isAnalyzing}
          className="w-full gap-2 bg-gradient-to-r from-primary to-secondary hover:opacity-90"
        >
          <Sparkles className="w-4 h-4" />
          {isAnalyzing ? "Analyzing with AI..." : "Analyze with AI"}
        </Button>
      )}
    </Card>
  );
};
