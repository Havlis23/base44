
import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Development_Project, User } from "@/entities/all";
import { createPageUrl } from "@/utils";

import PublicProjectDetail from "../components/PublicProjectDetail";

export default function DetailProjektu() {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id');
  const navigate = useNavigate();
  const [projekt, setProjekt] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadProjekt = async () => {
      if (!id) {
        navigate(createPageUrl("VerejneTrziste"));
        return;
      }
      try {
        const projekty = await Development_Project.list();
        const foundProjekt = projekty.find(p => p.id === id);
        if (foundProjekt) {
          setProjekt(foundProjekt);
        } else {
          navigate(createPageUrl("VerejneTrziste"));
        }
      } catch (error) {
        console.error("Chyba při načítání projektu:", error);
        navigate(createPageUrl("VerejneTrziste"));
      }
      setIsLoading(false);
    };

    loadProjekt();
  }, [id, navigate]);

  if (isLoading) {
    return (
      <div className="p-8 max-w-6xl mx-auto bg-slate-50 min-h-screen">
        <div className="bg-white rounded-3xl p-8 shadow-sm animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/2 mb-6"></div>
          <div className="h-64 bg-gray-200 rounded-2xl mb-6"></div>
          <div className="space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!projekt) {
    return (
      <div className="p-8 max-w-6xl mx-auto bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-700 mb-2">Projekt nenalezen</h1>
          <p className="text-gray-500">Požadovaný projekt neexistuje.</p>
        </div>
      </div>
    );
  }

  return (
    <PublicProjectDetail 
      projekt={projekt} 
      onBack={() => navigate(createPageUrl("VerejneTrziste"))} 
    />
  );
}
