
import React, { useState, useEffect, useCallback } from "react";
import { User, UserProjectInterest, ProjectUpdate, UserProjectNote } from "@/entities/all";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  MapPin,
  TrendingUp,
  Calendar,
  Mail,
  Phone,
  Building,
  Shield,
  Image as ImageIcon,
  Paperclip,
  FileText,
  Download,
  Heart,
  Plus,
  Save,
  BookUser
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cs } from 'date-fns/locale';

import ContactOwnerDialog from "./ContactOwnerDialog";

const faseColors = {
  "Příprava": "bg-orange-100 text-orange-800 border-orange-200",
  "Plánování": "bg-blue-100 text-blue-800 border-blue-200",
  "Výstavba": "bg-purple-100 text-purple-800 border-purple-200",
  "Dokončeno": "bg-green-100 text-green-800 border-green-200",
  "Prodej": "bg-yellow-100 text-yellow-800 border-yellow-200"
};

const DESCRIPTION_TRUNCATE_LENGTH = 250;

export default function PublicProjectDetail({ projekt, onBack }) {
  const [vlastnik, setVlastnik] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);
  const [isInterested, setIsInterested] = useState(false);
  const [isUpdatingInterest, setIsUpdatingInterest] = useState(false);

  const [updates, setUpdates] = useState([]);
  const [isLoadingUpdates, setIsLoadingUpdates] = useState(true);
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [isSavingUpdate, setIsSavingUpdate] = useState(false);
  const [newUpdate, setNewUpdate] = useState({
    date: new Date(),
    title: "",
    description: "",
  });

  const [note, setNote] = useState(null);
  const [noteContent, setNoteContent] = useState("");
  const [isLoadingNote, setIsLoadingNote] = useState(true);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);


  const loadUpdates = useCallback(async () => {
    if (!projekt || !projekt.id) return;
    setIsLoadingUpdates(true);
    try {
      // Fetch updates for the current project, ordered by date descending
      const projectUpdates = await ProjectUpdate.filter({ project_id: projekt.id }, '-date');
      setUpdates(projectUpdates);
    } catch (error) {
      console.error("Chyba při načítání aktualizací projektu:", error);
    }
    setIsLoadingUpdates(false);
  }, [projekt]);

  const loadNote = useCallback(async (user) => {
    // Changed to user.id for consistency with saving notes and the "chyba 422" fix
    if (!projekt || !projekt.id || !user || !user.id) {
      setIsLoadingNote(false);
      return;
    };
    setIsLoadingNote(true);
    try {
      // Use user_id for filtering, assuming it's the correct RLS identifier now
      const notes = await UserProjectNote.filter({ project_id: projekt.id, user_id: user.id });
      if (notes.length > 0) {
        setNote(notes[0]);
        setNoteContent(notes[0].note_content);
      } else {
        setNote(null);
        setNoteContent("");
      }
    } catch (error) {
      console.error("Chyba při načítání poznámky:", error);
    }
    setIsLoadingNote(false);
  }, [projekt]);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);

      try {
        // Pokusit se načíst aktuálního uživatele
        let user = null;
        try {
          user = await User.me();
          setCurrentUser(user);
        } catch (userError) {
          console.log("Uživatel není přihlášen nebo token je neplatný:", userError);
          setCurrentUser(null);
        }

        if(user) {
          await loadNote(user);
        } else {
          setIsLoadingNote(false);
        }

        // Načíst vlastníka projektu
        try {
          // Fetch specific user by ID directly instead of listing all users
          const foundUser = await User.get(projekt.vlastnik);
          setVlastnik(foundUser);
        } catch (usersError) {
          console.warn("Chyba při načítání vlastníka projektu:", usersError);
          setVlastnik(null);
        }

        // Zkontrolovat zájem, jen pokud je uživatel přihlášen a máme jeho ID
        if (user && user.id) {
          try {
            // Explicitně filtrujeme podle user_id i project_id pro spolehlivost a RLS
            const interests = await UserProjectInterest.filter({
              user_id: user.id,
              project_id: projekt.id
            });
            setIsInterested(interests.length > 0);
          } catch (interestError) {
            console.warn("Chyba při načítání zájmu o projekt:", interestError);
            setIsInterested(false);
          }
        } else {
          setIsInterested(false);
        }
      } catch (error) {
        console.error("Chyba při načítání dat:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
    loadUpdates();
  }, [projekt.vlastnik, projekt.id, loadNote, loadUpdates]);

  const handleSaveNote = async () => {
    if (!currentUser || !projekt.id || !currentUser.id) {
        console.error("Save Note Error: Missing currentUser, project ID, or current user ID. Cannot save.");
        return;
    }
    setIsSavingNote(true);

    try {
      if (note) {
        // Update existing note
        await UserProjectNote.update(note.id, {
          note_content: noteContent,
          // Přidáno user_id i při aktualizaci, aby se předešlo chybě 422
          user_id: currentUser.id
        });
      } else {
        // Create new note
        const noteDataToSave = {
            project_id: projekt.id,
            user_id: currentUser.id, // Consistent with loadNote and for RLS/correct foreign key
            note_content: noteContent,
        };
        await UserProjectNote.create(noteDataToSave);
      }
      await loadNote(currentUser);
      alert("Poznámka uložena!");
    } catch (error) {
      console.error("Chyba při ukládání poznámky:", error);
      alert("Došlo k chybě při ukládání poznámky.");
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleAddUpdate = async (e) => {
    e.preventDefault();
    if (!newUpdate.title || !newUpdate.date) {
      alert("Prosím vyplňte datum a název milníku.");
      return;
    }
    setIsSavingUpdate(true);
    try {
      await ProjectUpdate.create({
        ...newUpdate,
        project_id: projekt.id,
        // Format date to YYYY-MM-DD string for consistency with backend and Supabase Date type
        date: format(newUpdate.date, 'yyyy-MM-dd')
      });
      setNewUpdate({ date: new Date(), title: "", description: "" });
      setShowUpdateForm(false);
      await loadUpdates(); // Refresh the list
    } catch (error) {
      console.error("Chyba při ukládání aktualizace:", error);
      alert("Došlo k chybě při ukládání aktualizace.");
    } finally {
      setIsSavingUpdate(false);
    }
  };

  const handleInterestToggle = async () => {
    // Zkontrolovat, zda uživatel existuje a má ID
    if (isUpdatingInterest || !currentUser || !currentUser.id) {
      return;
    }

    setIsUpdatingInterest(true);
    try {
      if (isInterested) {
        // Odebrat zájem
        // Explicitně filtrujeme pro aktuálního uživatele a projekt
        const interests = await UserProjectInterest.filter({
          user_id: currentUser.id,
          project_id: projekt.id
        });
        if (interests.length > 0) {
          await UserProjectInterest.delete(interests[0].id);
        }
        setIsInterested(false);
      } else {
        // Přidat zájem
        // Explicitně předáme user_id spolu s project_id
        await UserProjectInterest.create({
          user_id: currentUser.id,
          project_id: projekt.id
        });
        setIsInterested(true);
      }
    } catch (error) {
      console.error("Chyba při změně zájmu:", error);
      alert("Došlo k chybě při změně zájmu o projekt.");
    }
    setIsUpdatingInterest(false);
  };

  const formatCurrency = (amount) => {
    if (!amount) return "Nespecifikováno";
    return new Intl.NumberFormat('cs-CZ', {
      style: 'currency',
      currency: 'CZK',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Nespecifikováno";
    const date = new Date(dateString);
    // Check if the date is valid
    if (isNaN(date.getTime())) {
      return "Nespecifikováno";
    }
    return date.toLocaleDateString('cs-CZ');
  };

  const renderFinancialDetails = () => {
    switch(projekt.typ_nabidky) {
      case 'Prodej':
        return (
          <div className="bg-green-50 rounded-2xl p-4">
            <h4 className="font-semibold text-gray-700 mb-2">Projekt na prodej</h4>
            <p className="text-2xl font-bold text-green-700">{formatCurrency(projekt.cena_projektu)}</p>
          </div>
        );
      case 'Hledám financování':
      case 'Hledám vlastní zdroje':
        return (
          <>
            <div className="bg-blue-50 rounded-2xl p-4">
              <h4 className="font-semibold text-gray-700 mb-2">Hledá se financování</h4>
              <p className="text-2xl font-bold text-blue-900">{formatCurrency(projekt.potrebna_castka)}</p>
            </div>
            {projekt.nabizene_zhodnoceni && (
              <div className="bg-blue-50 rounded-2xl p-4 mt-4">
                <h4 className="font-semibold text-gray-700 mb-2">Nabízené zhodnocení</h4>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  <p className="text-2xl font-bold text-blue-600">{projekt.nabizene_zhodnoceni}%</p>
                </div>
              </div>
            )}
          </>
        );
      case 'Hledám subdodavatele':
      case 'Realizovat projekt':
        return (
           <div className="bg-yellow-50 rounded-2xl p-4">
              <h4 className="font-semibold text-gray-700 mb-2">{projekt.typ_nabidky}</h4>
              <p className="text-gray-700 whitespace-pre-wrap">{projekt.specifikace_potreby}</p>
            </div>
        );
      default:
        return null;
    }
  }

  // Determine if the current user is the owner of the project
  const isOwner = currentUser && projekt.vlastnik === currentUser.id;

  return (
    <div className="bg-slate-50 min-h-screen overflow-x-hidden">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button
            variant="ghost"
            onClick={onBack}
            className="mb-4 hover:bg-gray-100 rounded-xl -ml-2"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Zpět na tržiště
          </Button>

          <div className="flex flex-col lg:flex-row justify-between items-start gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-blue-900 mb-2 break-words">
                {projekt.nazev_projektu}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-gray-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  <span className="text-base sm:text-lg">{projekt.lokalita}</span>
                </div>
                <Badge className={`${faseColors[projekt.faze_projektu]} border px-3 py-1 rounded-full font-medium`}>
                  {projekt.faze_projektu}
                </Badge>
              </div>
            </div>

            {/* Tlačítko srdíčka pro označení zájmu - zobrazeno jen pokud uživatel není vlastníkem a je přihlášen */}
            {!isOwner && currentUser && currentUser.id && (
              <Button
                variant={isInterested ? "default" : "outline"}
                onClick={handleInterestToggle}
                disabled={isUpdatingInterest}
                className={`rounded-xl px-4 sm:px-6 py-3 w-full sm:w-auto mt-4 lg:mt-0 ${
                  isInterested
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {isUpdatingInterest ? (
                  <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></div>
                ) : (
                  <Heart className={`w-5 h-5 mr-2 ${isInterested ? 'fill-current text-white' : 'text-red-500'}`} />
                )}
                {isInterested ? 'Sleduji projekt' : 'Sledovat projekt'}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Pravý sloupec - Finanční info, detaily, kontakt */}
          <div className="lg:col-span-1 space-y-6 lg:order-2">
            {/* Nabídka */}
            <Card className="bg-white rounded-3xl shadow-sm border-0">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-blue-900">Nabídka</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {renderFinancialDetails()}
              </CardContent>
            </Card>

            {/* Detaily projektu */}
            <Card className="bg-white rounded-3xl shadow-sm border-0">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-blue-900">
                  Detaily projektu
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-6">
                <div>
                  <h4 className="font-semibold text-gray-700 mb-1">Lokalita</h4>
                  <p className="text-gray-600 break-words">{projekt.kraj}</p>
                  <p className="text-sm text-gray-500 break-words">{projekt.lokalita}</p>
                  {projekt.adresa && (
                    <p className="text-sm text-gray-500 mt-1 break-words">{projekt.adresa}</p>
                  )}
                </div>
                <div>
                  <h4 className="font-semibold text-gray-700 mb-1">Typ projektu</h4>
                  <p className="text-gray-600 break-words">{projekt.typ_projektu || 'Nespecifikováno'}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-700 mb-1">Plánované dokončení</h4>
                  <p className="text-gray-600">{formatDate(projekt.planovane_dokonceni)}</p>
                </div>
                {projekt.typ_jednotek && (
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-1">Typ a počet jednotek</h4>
                    <p className="text-gray-600 break-words">
                      {projekt.pocet_jednotek ? `${projekt.pocet_jednotek} x ` : ''}
                      {projekt.typ_jednotek}
                    </p>
                    {projekt.typ_jednotek === 'Jiné' && projekt.popis_jednotek && <p className="text-sm text-gray-500 mt-1 break-words">{projekt.popis_jednotek}</p>}
                  </div>
                )}
                {projekt.developer_info && (
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-1">Developer</h4>
                    <p className="text-gray-600 break-words">
                      {projekt.developer_info === "Jiný (specifikovat)" && projekt.developer_custom_name
                        ? projekt.developer_custom_name
                        : projekt.developer_info}
                    </p>
                  </div>
                )}
                {projekt.stavebnik_info && (
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-1">Stavebník</h4>
                    <p className="text-gray-600 break-words">
                      {projekt.stavebnik_info === "Jiný (specifikovat)" && projekt.stavebnik_custom_name
                        ? projekt.stavebnik_custom_name
                        : projekt.stavebnik_info}
                    </p>
                  </div>
                )}
                <div>
                  <h4 className="font-semibold text-gray-700 mb-1">Datum přidání</h4>
                  <p className="text-gray-600">{formatDate(projekt.created_date)}</p>
                </div>
              </CardContent>
            </Card>

            {/* Moje soukromé poznámky */}
            {currentUser && (
              <Card className="bg-white rounded-3xl shadow-sm border-0">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-blue-900 flex items-center gap-3">
                    <BookUser className="w-6 h-6" />
                    Moje soukromé poznámky
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoadingNote ? (
                    <p className="text-gray-500 italic">Načítám poznámky...</p>
                  ) : (
                    <>
                      <Textarea
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        placeholder="Napište si sem své soukromé poznámky a propočty. Uvidíte je pouze vy."
                        className="h-40 rounded-xl border-gray-200"
                      />
                      <div className="flex justify-end mt-4">
                        <Button onClick={handleSaveNote} disabled={isSavingNote} className="rounded-xl bg-blue-900 hover:bg-blue-800 text-white">
                           {isSavingNote ? (
                            <>
                              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></div>
                              Ukládám...
                            </>
                          ) : (
                            <>
                              <Save className="w-4 h-4 mr-2" />
                              Uložit poznámku
                            </>
                          )}
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Postup Projektu */}
            <Card className="bg-white rounded-3xl shadow-sm border-0">
              <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <CardTitle className="text-xl font-bold text-blue-900">
                  Postup projektu
                </CardTitle>
                {isOwner && (
                  <Button
                    variant={showUpdateForm ? "outline" : "default"}
                    onClick={() => setShowUpdateForm(!showUpdateForm)}
                    className={`rounded-xl w-full sm:w-auto ${showUpdateForm ? 'border-gray-300 text-gray-700 hover:bg-gray-50' : 'bg-blue-900 hover:bg-blue-800 text-white'}`}
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    {showUpdateForm ? 'Zavřít' : 'Přidat aktualizaci'}
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {isOwner && showUpdateForm && (
                  <form onSubmit={handleAddUpdate} className="p-4 mb-6 bg-gray-50 rounded-2xl border space-y-4">
                    <h3 className="font-semibold text-lg text-gray-800">Nová aktualizace</h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="update-title">Název milníku</Label>
                        <Input
                          id="update-title"
                          value={newUpdate.title}
                          onChange={(e) => setNewUpdate({ ...newUpdate, title: e.target.value })}
                          placeholder="Např. Získáno stavební povolení"
                          className="mt-1 rounded-xl"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="update-date">Datum</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant={"outline"}
                              className="w-full justify-start text-left font-normal mt-1 rounded-xl"
                            >
                              <Calendar className="mr-2 h-4 w-4" />
                              {newUpdate.date ? format(newUpdate.date, "PPP", { locale: cs }) : <span>Vyberte datum</span>}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <CalendarComponent
                              mode="single"
                              selected={newUpdate.date}
                              onSelect={(d) => setNewUpdate({ ...newUpdate, date: d })}
                              initialFocus
                              locale={cs}
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="update-description">Popis (volitelné)</Label>
                      <Textarea
                        id="update-description"
                        value={newUpdate.description}
                        onChange={(e) => setNewUpdate({ ...newUpdate, description: e.target.value })}
                        placeholder="Detailnější popis..."
                        className="mt-1 rounded-xl"
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit" disabled={isSavingUpdate} className="rounded-xl bg-blue-900 hover:bg-blue-800 text-white">
                        {isSavingUpdate ? (
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></div>
                        ) : (
                          <Save className="w-4 h-4 mr-2" />
                        )}
                        {isSavingUpdate ? 'Ukládám...' : 'Uložit milník'}
                      </Button>
                    </div>
                  </form>
                )}

                {isLoadingUpdates ? (
                  <p className="text-gray-500 italic">Načítám aktualizace...</p>
                ) : updates.length > 0 ? (
                  <div className="relative pl-8">
                    <div className="absolute left-[15px] top-0 bottom-0 w-0.5 bg-gray-200"></div>
                    {updates.map((update, index) => (
                      <div key={update.id} className="relative mb-8">
                        {/* Timeline dot */}
                        <div className="absolute -left-[3px] top-1 w-8 h-8 bg-white border-4 border-blue-500 rounded-full flex items-center justify-center">
                          {/* Optional icon inside dot, or just leave it as a dot */}
                        </div>
                        <p className="font-semibold text-gray-500 text-sm mb-1 ml-10">{format(new Date(update.date), "d. MMMM yyyy", { locale: cs })}</p>
                        <h4 className="font-bold text-lg text-gray-800 ml-10">{update.title}</h4>
                        {update.description && <p className="text-gray-600 mt-1 ml-10">{update.description}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">Zatím nebyly přidány žádné aktualizace postupu.</p>
                )}
              </CardContent>
            </Card>

            {/* Kontakt na vlastníka */}
            {!isLoading && vlastnik && (
              <Card className="bg-white rounded-3xl shadow-sm border-0 sticky top-28">
                <CardHeader>
                  <CardTitle className="text-lg font-bold text-blue-900">
                    Kontakt
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-2xl">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-lg font-bold text-blue-800">
                        {vlastnik.jmeno ? vlastnik.jmeno[0].toUpperCase() : vlastnik.email[0].toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-blue-900 break-words">
                        {vlastnik.jmeno || vlastnik.email}
                      </h4>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {vlastnik.role_tags && vlastnik.role_tags.length > 0 && (
                          <div className="flex gap-1 flex-wrap">
                            {vlastnik.role_tags.slice(0, 2).map((role) => (
                              <Badge key={role} variant="outline" className="text-xs px-2 py-0 rounded-full">
                                {role}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {vlastnik.je_overeny && (
                          <div className="flex items-center gap-1">
                            <Shield className="w-3 h-3 text-green-600" />
                            <span className="text-xs text-green-600 font-medium">Ověřený</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <Mail className="w-5 h-5 text-gray-400 mt-1 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-700">E-mail</p>
                        <a
                          href={`mailto:${vlastnik.email}`}
                          className="text-blue-600 hover:text-blue-800 break-all"
                        >
                          {vlastnik.email}
                        </a>
                      </div>
                    </div>

                    {vlastnik.telefon && (
                      <div className="flex items-start gap-3">
                        <Phone className="w-5 h-5 text-gray-400 mt-1 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-700">Telefon</p>
                          <a
                            href={`tel:${vlastnik.telefon}`}
                            className="text-blue-600 hover:text-blue-800 break-all"
                          >
                            {vlastnik.telefon}
                          </a>
                        </div>
                      </div>
                    )}

                    {vlastnik.firma && (
                      <div className="flex items-start gap-3">
                        <Building className="w-5 h-5 text-gray-400 mt-1 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-700">Firma</p>
                          <p className="text-gray-600 break-words">{vlastnik.firma}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {!isOwner && currentUser && currentUser.id && (
                    <ContactOwnerDialog projekt={projekt} vlastnik={vlastnik} />
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Levý sloupec - Vizualizace, popis, dokumentace */}
          <div className="lg:col-span-2 space-y-8 lg:order-1">
            {/* Obrázky/Vizualizace */}
            {projekt.vizualizace && projekt.vizualizace.length > 0 ? (
              <Card className="bg-white rounded-3xl shadow-sm border-0 overflow-hidden">
                <div className="relative">
                  <img
                    src={projekt.vizualizace[selectedImage]}
                    alt={`${projekt.nazev_projektu} - vizualizace`}
                    className="w-full h-64 md:h-80 lg:h-96 object-cover"
                  />
                  {projekt.vizualizace.length > 1 && (
                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2">
                      {projekt.vizualizace.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setSelectedImage(index)}
                          className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full transition-colors ${
                            index === selectedImage ? 'bg-white' : 'bg-white/50'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
                {projekt.vizualizace.length > 1 && (
                  <CardContent className="p-2 sm:p-4">
                    <div className="flex gap-2 overflow-x-auto pb-2 -mx-2 px-2">
                      {projekt.vizualizace.map((url, index) => (
                        <img
                          key={index}
                          src={url}
                          alt={`Miniatura ${index + 1}`}
                          className={`w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg sm:rounded-xl cursor-pointer border-2 transition-colors flex-shrink-0 ${
                            index === selectedImage ? 'border-blue-500' : 'border-transparent'
                          }`}
                          onClick={() => setSelectedImage(index)}
                        />
                      ))}
                    </div>
                  </CardContent>
                )}
              </Card>
            ) : (
              <Card className="bg-gradient-to-br from-blue-100 to-blue-200 rounded-3xl shadow-sm border-0">
                <CardContent className="p-16 text-center text-blue-600">
                  <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">Bez vizualizace</p>
                </CardContent>
              </Card>
            )}

            {/* Popis */}
            <Card className="bg-white rounded-3xl shadow-sm border-0">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-blue-900">
                  O projektu
                </CardTitle>
              </CardHeader>
              <CardContent>
                {projekt.popis ? (
                   <div>
                    <p className={`text-gray-700 leading-relaxed whitespace-pre-wrap transition-all duration-300 ${!isDescriptionExpanded && projekt.popis.length > DESCRIPTION_TRUNCATE_LENGTH ? 'max-h-24 overflow-hidden mask-fade-to-bottom' : 'max-h-none'}`}>
                      {projekt.popis}
                    </p>
                    {projekt.popis.length > DESCRIPTION_TRUNCATE_LENGTH && (
                      <Button
                        variant="link"
                        className="pl-0 mt-2 text-blue-600 hover:text-blue-800"
                        onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                      >
                        {isDescriptionExpanded ? 'Zobrazit méně' : 'Zobrazit více'}
                      </Button>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">Popis projektu nebyl uveden.</p>
                )}
              </CardContent>
            </Card>

            {/* Dokumentace */}
            <Card className="bg-white rounded-3xl shadow-sm border-0">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-blue-900 flex items-center gap-3">
                  <Paperclip className="w-6 h-6" />
                  Projektová dokumentace
                </CardTitle>
              </CardHeader>
              <CardContent>
                {projekt.dokumentace && projekt.dokumentace.length > 0 ? (
                  <div className="space-y-3">
                    {projekt.dokumentace.map((url, index) => {
                      const fileName = decodeURIComponent(url.split('/').pop().split('?')[0]);
                      return (
                        <a
                          key={index}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-center justify-between p-3 sm:p-4 bg-gray-50 rounded-xl hover:bg-blue-50 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <FileText className="w-5 h-5 text-gray-500 flex-shrink-0" />
                            <span className="text-sm font-medium text-blue-600 group-hover:underline truncate break-all">
                              {fileName}
                            </span>
                          </div>
                          <Download className="w-5 h-5 text-gray-400 group-hover:text-blue-600 flex-shrink-0 ml-2" />
                        </a>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">K tomuto projektu nebyla nahrána žádná dokumentace.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
