import { useEffect, useState } from "react";
import { Navigation } from "@/components/Navigation";
import { DomainCard } from "@/components/DomainCard";
import { supabase } from "@/integrations/supabase/client";
import { Star } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Favorite {
  id: string;
  domain_name: string;
  extension: string;
  ai_score: number;
  added_at: string;
}

const Favorites = () => {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Check auth
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      } else {
        loadFavorites();
      }
    });
  }, [navigate]);

  const loadFavorites = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("favorites")
        .select("*")
        .eq("user_id", user.id)
        .order("added_at", { ascending: false });

      if (error) throw error;
      setFavorites(data || []);
    } catch (error) {
      console.error("Error loading favorites:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted">
        <Navigation />
        <div className="container mx-auto px-4 py-8 text-center">
          <p>Loading favorites...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted">
      <Navigation />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <Star className="w-8 h-8 text-yellow-500 fill-current" />
            <h1 className="text-4xl font-bold">Your Favorites</h1>
          </div>

          {favorites.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-yellow-500/20 to-orange-500/20 flex items-center justify-center">
                <Star className="w-12 h-12 text-yellow-500" />
              </div>
              <h3 className="text-2xl font-semibold mb-2">No favorites yet</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Start searching for domains and mark your favorites to see them here
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {favorites.map((fav) => {
                const domainParts = fav.domain_name.match(/^(.+?)(\.[a-z]+)$/);
                const domain = domainParts?.[1] || fav.domain_name;
                const extension = domainParts?.[2] || fav.extension;

                return (
                  <DomainCard
                    key={fav.id}
                    domain={domain}
                    extension={extension}
                    isFavorite={true}
                    onFavoriteToggle={loadFavorites}
                  />
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Favorites;
