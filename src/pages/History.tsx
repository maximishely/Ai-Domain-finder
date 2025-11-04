import { useEffect, useState } from "react";
import { Navigation } from "@/components/Navigation";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { History as HistoryIcon, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

interface SearchHistory {
  id: string;
  keyword: string;
  filters: any;
  results_count: number;
  searched_at: string;
}

const History = () => {
  const [history, setHistory] = useState<SearchHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Check auth
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      } else {
        loadHistory();
      }
    });
  }, [navigate]);

  const loadHistory = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("search_history")
        .select("*")
        .eq("user_id", user.id)
        .order("searched_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error("Error loading history:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted">
        <Navigation />
        <div className="container mx-auto px-4 py-8 text-center">
          <p>Loading history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted">
      <Navigation />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <HistoryIcon className="w-8 h-8 text-primary" />
            <h1 className="text-4xl font-bold">Search History</h1>
          </div>

          {history.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                <HistoryIcon className="w-12 h-12 text-primary" />
              </div>
              <h3 className="text-2xl font-semibold mb-2">No search history</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Your previous searches will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((item) => (
                <Card key={item.id} className="p-5 hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center flex-shrink-0">
                        <Search className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold mb-1 truncate">
                          {item.keyword}
                        </h3>
                        <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                          <span className="bg-muted px-2 py-1 rounded">
                            {item.filters?.tld || "N/A"}
                          </span>
                          <span className="bg-muted px-2 py-1 rounded">
                            {item.filters?.type || "All types"}
                          </span>
                          <span className="bg-muted px-2 py-1 rounded">
                            {item.results_count} results
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground whitespace-nowrap ml-4">
                      {format(new Date(item.searched_at), "MMM d, yyyy")}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default History;
