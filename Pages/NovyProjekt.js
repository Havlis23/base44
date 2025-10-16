
import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Development_Project, User } from "@/entities/all";
import { createPageUrl } from "@/utils";

import ProjectForm from "../components/ProjectForm";

export default function NovyProjekt() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  
  const [isLoading, setIsLoading] = useState(!!editId);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [projekt, setProjekt] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const userData = await User.me();
        setUser(userData);
        
        if (editId) {
          const projektData = await Development_Project.list();
          const foundProjekt = projektData.find(p => p.id === editId);
          if (foundProjekt) {
            // Kontrola, zda je uživatel vlastníkem
            if (foundProjekt.vlastnik !== userData.id) {
              alert("Nemáte oprávnění upravovat tento projekt.");
              navigate(createPageUrl("Dashboard"));
              return;
            }
            setProjekt(foundProjekt);
          } else {
             alert("Projekt nebyl nalezen.");
             navigate(createPageUrl("Dashboard"));
             return; // Stop further execution if project not found
          }
        }
      } catch (error) {
        console.error("Chyba při načítání dat:", error);
      }
      setIsLoading(false);
    };

    loadData();
  }, [editId, navigate]);

  const handleSave = async (formData) => {
    setIsSaving(true);
    try {
      const dataToSave = {
        ...formData,
        vlastnik: user.id
      };

      if (editId) {
        await Development_Project.update(editId, dataToSave);
      } else {
        await Development_Project.create(dataToSave);
      }
      
      navigate(createPageUrl("Dashboard"));
    } catch (error) {
      console.error("Chyba při ukládání projektu:", error);
      alert("Došlo k chybě při ukládání projektu.");
    }
    setIsSaving(false);
  };

  const handleDelete = async () => {
    if (!editId || !projekt) return;

    if (window.confirm("Opravdu si přejete smazat tento projekt? Tato akce je nevratná.")) {
      setIsDeleting(true);
      try {
        await Development_Project.delete(editId);
        navigate(createPageUrl("Dashboard"));
      } catch (error) {
        console.error("Chyba při mazání projektu:", error);
        alert("Došlo k chybě při mazání projektu.");
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleCancel = () => {
    navigate(createPageUrl("Dashboard"));
  };

  if (isLoading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-white rounded-3xl p-8 shadow-sm animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="space-y-6">
            {Array(5).fill(0).map((_, i) => (
              <div key={i}>
                <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                <div className="h-10 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto bg-slate-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl lg:text-4xl font-bold text-blue-900 mb-2">
          {editId ? 'Upravit projekt' : 'Nový projekt'}
        </h1>
        <p className="text-gray-600 text-lg">
          {editId ? 'Upravte údaje o vašem projektu' : 'Přidejte nový realitní projekt do tržiště'}
        </p>
      </div>

      <ProjectForm
        projekt={projekt}
        onSave={handleSave}
        onCancel={handleCancel}
        onDelete={editId ? handleDelete : undefined}
        isSaving={isSaving}
        isDeleting={isDeleting}
      />
    </div>
  );
}
