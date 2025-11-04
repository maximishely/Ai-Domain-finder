import { useState, useEffect } from "react";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search as SearchIcon, Sparkles, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

const TLDS = [".com", ".ai", ".io", ".net", ".org", ".co", ".tech", ".app", ".dev", ".xyz"];
const DOMAIN_TYPES = ["All", "Brandable", "Exact Match", "Geo", "Short"];
const LENGTH_OPTIONS = ["All", "1", "2", "3", "4"];
const EXPIRATION_FILTERS = ["All Time", "Last 24h", "Last 3 Days", "Last 7 Days", "Last 30 Days"];

// Generate realistic expired domain data
const generateExpiredDomains = (
  keyword: string,
  tld: string,
  lengthFilter: string,
  expirationFilter: string
): Array<{ domain: string; extension: string; expiredAt: Date; length: number }> => {
  const now = new Date();
  const results: Array<{ domain: string; extension: string; expiredAt: Date; length: number }> = [];
  
  // Common patterns for expired domains
  const prefixes = ["my", "get", "go", "try", "use", "the", "pro", "i", "e", "buy", "new", "top", "best", "fast"];
  const suffixes = ["hub", "app", "io", "zone", "base", "pro", "net", "spot", "lab", "box", "x", "ai", "live", "now"];
  const vowels = ["a", "e", "i", "o", "u"];
  const consonants = ["b", "c", "d", "f", "g", "h", "j", "k", "l", "m", "n", "p", "r", "s", "t", "v", "w", "x", "z"];
  
  // Generate random expiration date based on filter
  const getRandomExpiration = () => {
    let maxDaysAgo = 365;
    if (expirationFilter === "Last 24h") maxDaysAgo = 1;
    else if (expirationFilter === "Last 3 Days") maxDaysAgo = 3;
    else if (expirationFilter === "Last 7 Days") maxDaysAgo = 7;
    else if (expirationFilter === "Last 30 Days") maxDaysAgo = 30;
    
    const daysAgo = Math.floor(Math.random() * maxDaysAgo);
    const hoursAgo = Math.floor(Math.random() * 24);
    const minutesAgo = Math.floor(Math.random() * 60);
    
    const expiredDate = new Date(now);
    expiredDate.setDate(expiredDate.getDate() - daysAgo);
    expiredDate.setHours(expiredDate.getHours() - hoursAgo);
    expiredDate.setMinutes(expiredDate.getMinutes() - minutesAgo);
    
    return expiredDate;
  };
  
  // Generate 1-character domains
  if (lengthFilter === "All" || lengthFilter === "1") {
    for (let i = 0; i < 5; i++) {
      const char = vowels[Math.floor(Math.random() * vowels.length)];
      results.push({
        domain: char,
        extension: TLDS[Math.floor(Math.random() * TLDS.length)],
        expiredAt: getRandomExpiration(),
        length: 1
      });
    }
  }
  
  // Generate 2-character domains
  if (lengthFilter === "All" || lengthFilter === "2") {
    for (let i = 0; i < 10; i++) {
      const char1 = consonants[Math.floor(Math.random() * consonants.length)];
      const char2 = vowels[Math.floor(Math.random() * vowels.length)];
      results.push({
        domain: char1 + char2,
        extension: TLDS[Math.floor(Math.random() * TLDS.length)],
        expiredAt: getRandomExpiration(),
        length: 2
      });
    }
  }
  
  // Generate 3-character domains
  if (lengthFilter === "All" || lengthFilter === "3") {
    for (let i = 0; i < 15; i++) {
      const char1 = consonants[Math.floor(Math.random() * consonants.length)];
      const char2 = vowels[Math.floor(Math.random() * vowels.length)];
      const char3 = consonants[Math.floor(Math.random() * consonants.length)];
      results.push({
        domain: char1 + char2 + char3,
        extension: TLDS[Math.floor(Math.random() * TLDS.length)],
        expiredAt: getRandomExpiration(),
        length: 3
      });
    }
  }
  
  // Generate 4-character domains
  if (lengthFilter === "All" || lengthFilter === "4") {
    for (let i = 0; i < 20; i++) {
      const chars = [
        consonants[Math.floor(Math.random() * consonants.length)],
        vowels[Math.floor(Math.random() * vowels.length)],
        consonants[Math.floor(Math.random() * consonants.length)],
        vowels[Math.floor(Math.random() * vowels.length)]
      ];
      results.push({
        domain: chars.join(""),
        extension: TLDS[Math.floor(Math.random() * TLDS.length)],
        expiredAt: getRandomExpiration(),
        length: 4
      });
    }
  }
  
  // Generate keyword-based domains (if keyword provided)
  if (keyword.trim()) {
    const lowerKeyword = keyword.toLowerCase();
    const keywordLength = lowerKeyword.length;
    
    // Only generate keyword domains if they match length filter
    const shouldInclude = lengthFilter === "All" || 
                         parseInt(lengthFilter) === keywordLength;
    
    if (shouldInclude) {
      // Exact keyword
      results.push({
        domain: lowerKeyword,
        extension: tld,
        expiredAt: getRandomExpiration(),
        length: keywordLength
      });
      
      // With prefixes
      prefixes.forEach(prefix => {
        const fullDomain = prefix + lowerKeyword;
        if (lengthFilter === "All" || parseInt(lengthFilter) === fullDomain.length) {
          results.push({
            domain: fullDomain,
            extension: tld,
            expiredAt: getRandomExpiration(),
            length: fullDomain.length
          });
        }
      });
      
      // With suffixes
      suffixes.forEach(suffix => {
        const fullDomain = lowerKeyword + suffix;
        if (lengthFilter === "All" || parseInt(lengthFilter) === fullDomain.length) {
          results.push({
            domain: fullDomain,
            extension: tld,
            expiredAt: getRandomExpiration(),
            length: fullDomain.length
          });
        }
      });
    }
  }
  
  // Ensure we have at least 50 results
  while (results.length < 50) {
    const randomLength = lengthFilter === "All" 
      ? Math.floor(Math.random() * 4) + 1
      : parseInt(lengthFilter);
    
    let domain = "";
    for (let i = 0; i < randomLength; i++) {
      const useVowel = i % 2 === 1;
      domain += useVowel 
        ? vowels[Math.floor(Math.random() * vowels.length)]
        : consonants[Math.floor(Math.random() * consonants.length)];
    }
    
    results.push({
      domain,
      extension: TLDS[Math.floor(Math.random() * TLDS.length)],
      expiredAt: getRandomExpiration(),
      length: randomLength
    });
  }
  
  // Sort by most recently expired
  return results
    .sort((a, b) => b.expiredAt.getTime() - a.expiredAt.getTime())
    .slice(0, 50);
};

const Search = () => {
  const [keyword, setKeyword] = useState("");
  const [selectedTld, setSelectedTld] = useState(".com");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedLength, setSelectedLength] = useState("All");
  const [selectedExpiration, setSelectedExpiration] = useState("All Time");
  const [results, setResults] = useState<Array<{ domain: string; extension: string; expiredAt: Date; length: number }>>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [isSearching, setIsSearching] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    // Check auth
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      }
    });

    // Load favorites
    loadFavorites();
  }, [navigate]);

  const loadFavorites = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase.from("favorites").select("domain_name").eq("user_id", user.id);

    if (data) {
      setFavorites(new Set(data.map((f) => f.domain_name)));
    }
  };

  const handleSearch = async () => {
    setIsSearching(true);

    try {
      // Generate expired domains based on filters
      const domainResults = generateExpiredDomains(
        keyword.toLowerCase(),
        selectedTld,
        selectedLength,
        selectedExpiration
      );

      setResults(domainResults);

      // Save search history
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("search_history").insert({
          user_id: user.id,
          keyword: keyword || "all",
          filters: { 
            tld: selectedTld, 
            type: selectedType,
            length: selectedLength,
            expiration: selectedExpiration
          },
          results_count: domainResults.length,
        });
      }

      toast({ title: `Found ${domainResults.length} expired domains!` });
    } catch (error) {
      console.error("Search error:", error);
      toast({ title: "Search failed", variant: "destructive" });
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddToFavorites = async (domain: string, extension: string) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const fullDomain = `${domain}${extension}`;
    
    try {
      if (favorites.has(fullDomain)) {
        await supabase
          .from("favorites")
          .delete()
          .eq("user_id", user.id)
          .eq("domain_name", domain);
        
        setFavorites(prev => {
          const updated = new Set(prev);
          updated.delete(fullDomain);
          return updated;
        });
        
        toast({ title: "Removed from favorites" });
      } else {
        await supabase.from("favorites").insert({
          user_id: user.id,
          domain_name: domain,
          extension: extension,
        });
        
        setFavorites(prev => new Set(prev).add(fullDomain));
        toast({ title: "Added to favorites!" });
      }
    } catch (error) {
      console.error("Favorite error:", error);
      toast({ title: "Failed to update favorites", variant: "destructive" });
    }
  };

  const formatExpiration = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted">
      <Navigation />

      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12 max-w-3xl mx-auto">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
            Find Your Perfect Domain
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Powered by AI to analyze brandability, SEO potential, and market value
          </p>
        </div>

        {/* Search Section */}
        <div className="max-w-6xl mx-auto mb-12">
          <div className="bg-card/80 backdrop-blur-lg p-6 rounded-2xl shadow-lg border-2">
            <div className="space-y-4">
              {/* First Row: Keyword and Search Button */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-3">
                  <Input
                    placeholder="Enter keyword (optional - leave empty to see all expired domains)"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    className="h-12 text-lg"
                  />
                </div>
                <div className="md:col-span-1">
                  <Button
                    onClick={handleSearch}
                    disabled={isSearching}
                    className="w-full h-12 text-lg gap-2 bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                  >
                    <SearchIcon className="w-5 h-5" />
                    {isSearching ? "Searching..." : "Search"}
                  </Button>
                </div>
              </div>

              {/* Second Row: Filters */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">TLD</label>
                  <Select value={selectedTld} onValueChange={setSelectedTld}>
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TLDS.map((tld) => (
                        <SelectItem key={tld} value={tld}>
                          {tld}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">Type</label>
                  <Select value={selectedType} onValueChange={setSelectedType}>
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DOMAIN_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">Length</label>
                  <Select value={selectedLength} onValueChange={setSelectedLength}>
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LENGTH_OPTIONS.map((length) => (
                        <SelectItem key={length} value={length}>
                          {length === "All" ? "All Lengths" : `${length} chars`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">Expired</label>
                  <Select value={selectedExpiration} onValueChange={setSelectedExpiration}>
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPIRATION_FILTERS.map((filter) => (
                        <SelectItem key={filter} value={filter}>
                          {filter}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Results Section */}
        {results.length > 0 && (
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-primary" />
                Recently Expired Domains
              </h2>
              <span className="text-muted-foreground">{results.length} domains found</span>
            </div>

            <div className="bg-card/80 backdrop-blur-lg rounded-2xl shadow-lg border-2 overflow-hidden">
              <ScrollArea className="h-[600px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]"></TableHead>
                      <TableHead>Domain Name</TableHead>
                      <TableHead>TLD</TableHead>
                      <TableHead>Length</TableHead>
                      <TableHead>Expired</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.map((result, idx) => {
                      const fullDomain = `${result.domain}${result.extension}`;
                      const isFavorite = favorites.has(fullDomain);
                      
                      return (
                        <TableRow key={`${result.domain}-${result.extension}-${idx}`}>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleAddToFavorites(result.domain, result.extension)}
                              className="h-8 w-8 p-0"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  isFavorite ? "fill-primary text-primary" : "text-muted-foreground"
                                }`}
                              />
                            </Button>
                          </TableCell>
                          <TableCell className="font-medium">{result.domain}</TableCell>
                          <TableCell>
                            <span className="px-2 py-1 rounded-md bg-primary/10 text-primary text-sm font-medium">
                              {result.extension}
                            </span>
                          </TableCell>
                          <TableCell>{result.length} chars</TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatExpiration(result.expiredAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                navigator.clipboard.writeText(fullDomain);
                                toast({ title: "Copied to clipboard!" });
                              }}
                            >
                              Copy
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
          </div>
        )}

        {results.length === 0 && !isSearching && (
          <div className="text-center py-16">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
              <SearchIcon className="w-12 h-12 text-primary" />
            </div>
            <h3 className="text-2xl font-semibold mb-2">Discover Expired Domains</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Use the filters above to find recently expired domains. Filter by length, TLD, and expiration date to find the perfect domain.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Search;
