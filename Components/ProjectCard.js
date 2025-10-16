
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { User, UserProjectInterest } from "@/entities/all";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, TrendingUp, Calendar, Edit, Eye, Shield, Building, DollarSign, Heart, BookUser } from "lucide-react";

const faseColors = {
  "Příprava": "bg-orange-100 text-orange-800 border-orange-200",
  "Plánování": "bg-blue-100 text-blue-800 border-blue-200", 
  "Výstavba": "bg-purple-100 text-purple-800 border-purple-200",
  "Dokončeno": "bg-green-100 text-green-800 border-green-200",
  "Prodej": "bg-yellow-100 text-yellow-800 border-yellow-200"
};

export default function ProjectCard({ projekt, showActions = false, onClick, onUpdate, privateNote }) {
  const [vlastnik, setVlastnik] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [isInterested, setIsInterested] = useState(false);
  const [isUpdatingInterest, setIsUpdatingInterest] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      
      try {
        // Pokusit se načíst aktuálního uživatele
        let user = null;
        try {
          user = await User.me();
          setCurrentUser(user);
          console.log("ProjectCard - načten uživatel:", user?.email, "ID:", user?.id);
        } catch (userError) {
          console.log("Uživatel není přihlášen nebo token je neplatný:", userError);
          setCurrentUser(null);
        }

        // Načíst vlastníka projektu
        try {
          const users = await User.list();
          const foundUser = users.find(u => u.id === projekt.vlastnik);
          setVlastnik(foundUser);
        } catch (usersError) {
          console.warn("Chyba při načítání seznamu uživatelů:", usersError);
          setVlastnik(null);
        }

        // Zkontrolovat zájem, jen pokud je uživatel přihlášen
        if (user && user.id) {
          try {
            const interests = await UserProjectInterest.filter({ 
              user_id: user.id, 
              project_id: projekt.id 
            });
            setIsInterested(interests.length > 0);
            console.log("ProjectCard - zájem o projekt ID:", projekt.id, "nalezen:", interests.length > 0);
          } catch (interestError) {
            console.warn("Chyba při načítání zájmu o projekt:", interestError);
            setIsInterested(false);
          }
        } else {
          setIsInterested(false);
        }
      } catch (error) {
        console.error("Chyba při načítání dat pro ProjectCard:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [projekt]); // Dependency changed to 'projekt' to re-run effect when the project object changes

  const handleInterestToggle = async (e) => {
    e.stopPropagation();
    if (isUpdatingInterest || !currentUser || !currentUser.id) {
      console.log("ProjectCard - nelze togglenout zájem, uživatel:", currentUser?.email || "null");
      return;
    }

    console.log("ProjectCard - toggleuji zájem pro uživatele:", currentUser.email, "projekt ID:", projekt.id);
    setIsUpdatingInterest(true);
    try {
      if (isInterested) {
        console.log("ProjectCard - odebírám zájem");
        const interests = await UserProjectInterest.filter({ 
          user_id: currentUser.id, 
          project_id: projekt.id 
        });
        if (interests.length > 0) {
          await UserProjectInterest.delete(interests[0].id);
        }
        setIsInterested(false);
      } else {
        console.log("ProjectCard - přidávám zájem");
        await UserProjectInterest.create({
          user_id: currentUser.id,
          project_id: projekt.id
        });
        setIsInterested(true);
      }
      
      // Zavolej onUpdate pokud je dostupné (aktualizuje dashboard)
      if (onUpdate) {
        onUpdate();
      }
      console.log("ProjectCard - zájem úspěšně změněn");
    } catch (error) {
      console.error("Chyba při změně zájmu:", error);
      alert("Došlo k chybě při změně zájmu o projekt.");
    }
    setIsUpdatingInterest(false);
  };

  const formatCurrency = (amount) => {
    if (amount === null || amount === undefined) return "Nespecifikováno";
    return new Intl.NumberFormat('cs-CZ', {
      style: 'currency',
      currency: 'CZK',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };
  
  const formatDate = (dateString) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('cs-CZ');
  };

  const handleCardClick = () => {
    if (onClick) {
      onClick();
    }
  };

  const renderFinancialInfo = () => {
    switch (projekt.typ_nabidky) {
      case 'Prodej':
        if (projekt.cena_projektu === null || projekt.cena_projektu === undefined) return null;
        return (
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-green-600" />
            <span className="text-sm font-bold text-gray-800">
              Na prodej: {formatCurrency(projekt.cena_projektu)}
            </span>
          </div>
        );
      case 'Hledám financování':
      case 'Hledám vlastní zdroje':
        if (projekt.potrebna_castka === null || projekt.potrebna_castka === undefined) return null;
        return (
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-bold text-gray-800">
              Hledá se: {formatCurrency(projekt.potrebna_castka)}
            </span>
          </div>
        );
      default:
        return null;
    }
  };

  const isOwner = currentUser && projekt.vlastnik === currentUser.id;

  return (
    <Card 
      className={`bg-white rounded-3xl shadow-sm border-0 hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col ${
        onClick ? 'cursor-pointer hover:scale-105' : ''
      }`}
      onClick={handleCardClick}
    >
      {/* Obrázek projektu */}
      {projekt.vizualizace && projekt.vizualizace.length > 0 ? (
        <div className="h-48 bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center overflow-hidden relative">
          <img
            src={projekt.vizualizace[0]}
            alt={projekt.nazev_projektu}
            className="w-full h-full object-cover"
          />
          {!isOwner && currentUser && (
            <Button
              variant="ghost"
              size="icon"
              className={`absolute top-3 right-3 rounded-full w-10 h-10 ${
                isInterested 
                  ? 'bg-red-500/90 hover:bg-red-600 text-white' 
                  : 'bg-white/90 hover:bg-white text-gray-600'
              }`}
              onClick={handleInterestToggle}
              disabled={isUpdatingInterest || isLoading}
            >
              <Heart className={`w-5 h-5 ${isInterested ? 'fill-current' : ''}`} />
            </Button>
          )}
        </div>
      ) : (
        <div className="h-48 bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center relative">
          <div className="text-center text-blue-600">
            <div className="w-16 h-16 bg-white/50 rounded-2xl flex items-center justify-center mx-auto mb-2">
              <MapPin className="w-8 h-8" />
            </div>
            <p className="text-sm font-medium">Bez vizualizace</p>
          </div>
          {!isOwner && currentUser && (
            <Button
              variant="ghost"
              size="icon"
              className={`absolute top-3 right-3 rounded-full w-10 h-10 ${
                isInterested 
                  ? 'bg-red-500/90 hover:bg-red-600 text-white' 
                  : 'bg-white/90 hover:bg-white text-gray-600'
              }`}
              onClick={handleInterestToggle}
              disabled={isUpdatingInterest || isLoading}
            >
              <Heart className={`w-5 h-5 ${isInterested ? 'fill-current' : ''}`} />
            </Button>
          )}
        </div>
      )}

      <CardContent className="p-6 flex flex-col flex-grow">
        {/* Hlavička s názvem a fází */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-bold text-blue-900 mb-2 line-clamp-2">
              {projekt.nazev_projektu}
            </h3>
            <div className="flex items-center gap-2 text-gray-600 mb-1">
              <MapPin className="w-4 h-4" />
              <span className="text-sm">{projekt.kraj}</span>
            </div>
            {projekt.adresa && (
              <p className="text-xs text-gray-500 ml-6">{projekt.adresa}</p>
            )}
          </div>
          <Badge className={`${faseColors[projekt.faze_projektu]} border text-xs px-3 py-1 rounded-full font-medium`}>
            {projekt.faze_projektu}
          </Badge>
        </div>
        
        <div className="flex-grow">
          {/* Typ jednotek */}
          {projekt.typ_jednotek && (
            <div className="flex items-center gap-2 text-gray-600 mb-3">
              <Building className="w-4 h-4" />
              <span className="text-sm font-medium">
                {projekt.pocet_jednotek ? `${projekt.pocet_jednotek} x ` : ''}
                {projekt.typ_jednotek}
              </span>
            </div>
          )}

          {/* Finanční informace */}
          <div className="min-h-[2rem] mb-3">
            {renderFinancialInfo()}
          </div>

          {/* Popis */}
          {projekt.popis && (
            <p className="text-gray-600 text-sm line-clamp-2 mb-4">
              {projekt.popis}
            </p>
          )}

          {/* Soukromá poznámka */}
          {privateNote && privateNote.note_content && (
            <div className="mb-4 p-3 bg-yellow-50 border-l-4 border-yellow-300 rounded-lg">
              <div className="flex items-start gap-2">
                <BookUser className="w-5 h-5 text-yellow-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-yellow-800">Moje poznámka</p>
                  <p className="text-gray-700 text-sm italic line-clamp-2">
                    "{privateNote.note_content}"
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Datum dokončení */}
          {projekt.planovane_dokonceni && (
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
              <Calendar className="w-4 h-4" />
              <span>Dokončení: {formatDate(projekt.planovane_dokonceni)}</span>
            </div>
          )}
        </div>

        {/* Vlastník projektu */}
        {!isLoading && vlastnik && (
          <div className="border-t pt-4 mt-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-sm font-bold text-blue-800">
                    {vlastnik.jmeno ? vlastnik.jmeno[0].toUpperCase() : vlastnik.email[0].toUpperCase()}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {vlastnik.jmeno || vlastnik.email}
                  </p>
                  <div className="flex items-center gap-2">
                    {vlastnik.role_tags && vlastnik.role_tags.length > 0 && (
                      <div className="flex gap-1">
                        {vlastnik.role_tags.slice(0, 2).map((role) => (
                          <Badge key={role} variant="outline" className="text-xs px-2 py-0 rounded-full">
                            {role}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {vlastnik.je_overeny && (
                      <Shield className="w-3 h-3 text-green-600" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Akce */}
        {showActions && (
          <div className="flex gap-2 mt-4 pt-4 border-t">
            <Link to={createPageUrl(`NovyProjekt?edit=${projekt.id}`)} className="flex-1" onClick={(e) => e.stopPropagation()}>
              <Button variant="outline" size="sm" className="w-full rounded-xl border-gray-200">
                <Edit className="w-4 h-4 mr-2" />
                Upravit
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
