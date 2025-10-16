import React, { useState, useEffect } from "react";
import { Development_Project, User } from "@/entities/all";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, Building2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

import ProjectCard from "../components/ProjectCard";
import PublicProjectDetail from "../components/PublicProjectDetail";

export default function VerejneTrziste() {
  const [projekty, setProjekty] = useState([]);
  const [filteredProjekty, setFilteredProjekty] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);
  
  const [filters, setFilters] = useState({
    search: "",
    faze: "all",
    kraj: "all"
  });

  useEffect(() => {
    loadProjekty();
  }, []);

  useEffect(() => {
    const applyFilters = () => {
      let filtered = [...projekty];

      // Textové vyhledávání
      if (filters.search) {
        filtered = filtered.filter(p => 
          p.nazev_projektu?.toLowerCase().includes(filters.search.toLowerCase()) ||
          p.popis?.toLowerCase().includes(filters.search.toLowerCase()) ||
          p.lokalita?.toLowerCase().includes(filters.search.toLowerCase()) ||
          p.adresa?.toLowerCase().includes(filters.search.toLowerCase())
        );
      }

      // Filtr podle fáze
      if (filters.faze !== "all") {
        filtered = filtered.filter(p => p.faze_projektu === filters.faze);
      }

      // Filtr podle kraje
      if (filters.kraj !== "all") {
        filtered = filtered.filter(p => p.kraj === filters.kraj);
      }

      setFilteredProjekty(filtered);
    };

    applyFilters();
  }, [projekty, filters]);

  const loadProjekty = async () => {
    try {
      const data = await Development_Project.list("-created_date");
      setProjekty(data);
    } catch (error) {
      console.error("Chyba při načítání projektů:", error);
    }
    setIsLoading(false);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const getUniqueValues = (field) => {
    return [...new Set(projekty.map(p => p[field]).filter(Boolean))];
  };

  if (selectedProject) {
    return (
      <PublicProjectDetail 
        projekt={selectedProject} 
        onBack={() => setSelectedProject(null)} 
      />
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Hero sekce */}
      <div className="bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center mb-12">
            <h1 className="text-4xl lg:text-6xl font-bold mb-6">
              Realitní Tržiště
            </h1>
            <p className="text-xl lg:text-2xl text-blue-100 max-w-3xl mx-auto">
              Objevte investiční příležitosti a realitní projekty od ověřených developerů
            </p>
          </div>

          {/* Vyhledávání a filtry */}
          <Card className="bg-white/95 backdrop-blur-sm rounded-3xl shadow-xl max-w-4xl mx-auto">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      placeholder="Hledat projekty..."
                      value={filters.search}
                      onChange={(e) => handleFilterChange('search', e.target.value)}
                      className="pl-10 rounded-xl border-gray-200"
                    />
                  </div>
                </div>
                
                <Select value={filters.faze} onValueChange={(value) => handleFilterChange('faze', value)}>
                  <SelectTrigger className="rounded-xl border-gray-200">
                    <SelectValue placeholder="Fáze projektu" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Všechny fáze</SelectItem>
                    <SelectItem value="Příprava">Příprava</SelectItem>
                    <SelectItem value="Plánování">Plánování</SelectItem>
                    <SelectItem value="Výstavba">Výstavba</SelectItem>
                    <SelectItem value="Dokončeno">Dokončeno</SelectItem>
                    <SelectItem value="Prodej">Prodej</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={filters.kraj} onValueChange={(value) => handleFilterChange('kraj', value)}>
                  <SelectTrigger className="rounded-xl border-gray-200">
                    <SelectValue placeholder="Kraj" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Všechny kraje</SelectItem>
                    {getUniqueValues('kraj').sort().map((kraj) => (
                      <SelectItem key={kraj} value={kraj}>
                        {kraj}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Seznam projektů */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-blue-900">
              Dostupné projekty ({filteredProjekty.length})
            </h2>
            <p className="text-gray-600 mt-1">
              Investiční příležitosti na realitním trhu
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="bg-white rounded-3xl p-6 shadow-sm animate-pulse">
                <div className="h-40 bg-gray-200 rounded-2xl mb-4"></div>
                <div className="h-6 bg-gray-200 rounded w-3/4 mb-3"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : filteredProjekty.length === 0 ? (
          <Card className="bg-white rounded-3xl shadow-sm border-0 text-center py-12">
            <CardContent>
              <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-6" />
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                Žádné projekty nenalezeny
              </h3>
              <p className="text-gray-500">
                Zkuste upravit filtry nebo se podívejte později na nové projekty.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjekty.map((projekt) => (
              <ProjectCard 
                key={projekt.id} 
                projekt={projekt} 
                showActions={false}
                onClick={() => setSelectedProject(projekt)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}