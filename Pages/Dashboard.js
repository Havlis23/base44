
import React, { useState, useEffect } from "react";
import { Development_Project, User, UserProjectInterest, UserProjectNote } from "@/entities/all";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Building2, MapPin, TrendingUp, Eye, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import ProjectCard from "../components/ProjectCard";
import StatsOverview from "../components/StatsOverview";

export default function Dashboard() {
  const [mojeProjekty, setMojeProjekty] = useState([]);
  const [sledovaneProjekty, setSledovaneProjekty] = useState([]);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("moje");
  const [privateNotes, setPrivateNotes] = useState(new Map()); // Added state for private notes
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const userData = await User.me();
      setUser(userData);
      
     // Pokud uživatel nemá vyplněné jméno, přesměruj na profil
     // if (!userData.jmeno) {
     //   window.location.href = createPageUrl("Profil");
      //  return;
     // }

      // Načíst vlastní projekty
      const vlastniProjekty = await Development_Project.filter({ created_by: userData.email });
      setMojeProjekty(vlastniProjekty);

      // Načíst sledované projekty s explicitním user_id
      if (userData.id) {
        // Načíst všechny poznámky uživatele najednou pro lepší výkon
        const notesData = await UserProjectNote.filter({ created_by: userData.email });
        const notesMap = new Map(notesData.map(note => [note.project_id, note]));
        setPrivateNotes(notesMap);

        const zajmy = await UserProjectInterest.filter({ user_id: userData.id });
        if (zajmy.length > 0) {
          const projektIds = zajmy.map(z => z.project_id);
          const vsechnyProjekty = await Development_Project.list();
          const sledovane = vsechnyProjekty.filter(p => projektIds.includes(p.id));
          setSledovaneProjekty(sledovane);
        } else {
          setSledovaneProjekty([]); // No interests found, set to empty array
        }
      } else {
        setSledovaneProjekty([]); // No user ID, set to empty array
      }
      
    } catch (error) {
      console.error("Chyba při načítání dat:", error);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="bg-white rounded-3xl p-6 shadow-sm animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const celkemProjektu = mojeProjekty.length + sledovaneProjekty.length;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto bg-slate-50 min-h-screen">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-6">
        <div>
          <h1 className="text-3xl lg:text-4xl font-bold text-blue-900 mb-2">
            Vítejte zpět, {user?.jmeno || 'uživateli'}
          </h1>
          <p className="text-gray-600 text-lg">Správa vašich realitních projektů a zájmů</p>
        </div>
        
        <div className="flex gap-3 w-full lg:w-auto">
          <Link to={createPageUrl("VerejneTrziste")} className="flex-1 lg:flex-none">
            <Button 
              variant="outline" 
              className="w-full border-blue-200 text-blue-700 hover:bg-blue-50 rounded-xl"
            >
              <Eye className="w-5 h-5 mr-2" />
              Veřejné tržiště
            </Button>
          </Link>
          <Link to={createPageUrl("NovyProjekt")} className="flex-1 lg:flex-none">
            <Button className="w-full bg-blue-900 hover:bg-blue-800 text-white rounded-xl shadow-lg">
              <Plus className="w-5 h-5 mr-2" />
              Nový projekt
            </Button>
          </Link>
        </div>
      </div>

      <StatsOverview projekty={mojeProjekty} />

      <div className="mb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md bg-white rounded-2xl p-1 mb-6">
            <TabsTrigger 
              value="moje" 
              className="rounded-xl data-[state=active]:bg-blue-900 data-[state=active]:text-white"
            >
              <Building2 className="w-4 h-4 mr-2" />
              Moje projekty ({mojeProjekty.length})
            </TabsTrigger>
            <TabsTrigger 
              value="sledovane"
              className="rounded-xl data-[state=active]:bg-blue-900 data-[state=active]:text-white"
            >
              <Heart className="w-4 h-4 mr-2" />
              Sleduji ({sledovaneProjekty.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="moje">
            {mojeProjekty.length === 0 ? (
              <Card className="bg-white rounded-3xl shadow-sm border-0">
                <CardContent className="p-12 text-center">
                  <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-6" />
                  <h3 className="text-xl font-semibold text-gray-700 mb-2">
                    Zatím žádné projekty
                  </h3>
                  <p className="text-gray-500 mb-6">
                    Začněte přidáním prvního realitního projektu do tržiště.
                  </p>
                  <Link to={createPageUrl("NovyProjekt")}>
                    <Button className="bg-blue-900 hover:bg-blue-800 text-white rounded-xl">
                      <Plus className="w-5 h-5 mr-2" />
                      Přidat první projekt
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {mojeProjekty.map((projekt) => (
                  <ProjectCard 
                    key={projekt.id} 
                    projekt={projekt} 
                    showActions={true}
                    onClick={() => navigate(createPageUrl(`DetailProjektu?id=${projekt.id}`))}
                    onUpdate={loadData}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="sledovane">
            {sledovaneProjekty.length === 0 ? (
              <Card className="bg-white rounded-3xl shadow-sm border-0">
                <CardContent className="p-12 text-center">
                  <Heart className="w-16 h-16 text-gray-300 mx-auto mb-6" />
                  <h3 className="text-xl font-semibold text-gray-700 mb-2">
                    Zatím nesledujete žádné projekty
                  </h3>
                  <p className="text-gray-500 mb-6">
                    Projděte si veřejné tržiště a označte projekty, které vás zajímají.
                  </p>
                  <Link to={createPageUrl("VerejneTrziste")}>
                    <Button className="bg-blue-900 hover:bg-blue-800 text-white rounded-xl">
                      <Eye className="w-5 h-5 mr-2" />
                      Prohlížet tržiště
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sledovaneProjekty.map((projekt) => (
                  <ProjectCard 
                    key={projekt.id} 
                    projekt={projekt} 
                    showActions={false}
                    onClick={() => navigate(createPageUrl(`DetailProjektu?id=${projekt.id}`))}
                    onUpdate={loadData}
                    privateNote={privateNotes.get(projekt.id)} // Pass private note to ProjectCard
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
