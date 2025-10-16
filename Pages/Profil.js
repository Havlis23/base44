
import React, { useState, useEffect } from "react";
import { User } from "@/entities/User";
import { UserProfile } from "@/entities/UserProfile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Shield, Save, User as UserIcon, Check, FileText } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

export default function Profil() {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [formData, setFormData] = useState({
    jmeno: "",
    telefon: "",
    firma: "",
    role_tags: [],
    predstaveni: "",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const dostupneRole = ["Developer", "Investor", "Makléř/Zprostředkovatel"];

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      // Získat základní info o uživateli z User.me() (pouze id a email)
      const currentUser = await User.me();
      setUser(currentUser);
      
      // Pokusit se načíst UserProfile podle user_id
      const profiles = await UserProfile.filter({ user_id: currentUser.id });
      
      if (profiles.length > 0) {
        // UserProfile existuje
        const profile = profiles[0];
        setUserProfile(profile);
        setFormData({
          jmeno: profile.jmeno || "",
          telefon: profile.telefon || "",
          firma: profile.firma || "",
          role_tags: profile.role_tags || [],
          predstaveni: profile.predstaveni || "",
        });
      } else {
        // UserProfile neexistuje, vytvoříme nový s výchozími hodnotami
        // Zkontrolujeme, zda v localStorage není uložen referenční kód
        const referralCode = localStorage.getItem('referralCode');

        const newProfileData = {
          user_id: currentUser.id,
          user_email: currentUser.email,
          jmeno: currentUser.full_name || "",
          telefon: "",
          firma: "",
          role_tags: [],
          predstaveni: "",
          je_overeny: false,
        };
        
        if (referralCode) {
          newProfileData.referred_by_affiliate_code = referralCode;
        }

        const newProfile = await UserProfile.create(newProfileData);
        setUserProfile(newProfile);
        setFormData({
          jmeno: newProfile.jmeno || "",
          telefon: newProfile.telefon || "",
          firma: newProfile.firma || "",
          role_tags: newProfile.role_tags || [],
          predstaveni: newProfile.predstaveni || "",
        });
        
        // Po úspěšném uložení kódu jej můžeme smazat z localStorage
        if (referralCode) {
            localStorage.removeItem('referralCode');
        }
      }
    } catch (error) {
      console.error("Chyba při načítání profilu uživatele:", error);
      alert("Došlo k chybě při načítání vašeho profilu.");
    }
    setIsLoading(false);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleRoleToggle = (role) => {
    setFormData(prev => ({
      ...prev,
      role_tags: prev.role_tags.includes(role)
        ? prev.role_tags.filter(r => r !== role)
        : [...prev.role_tags, role]
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await UserProfile.update(userProfile.id, formData);
      await loadUserProfile();
      alert("Profil byl úspěšně uložen!");
    } catch (error) {
      console.error("Chyba při ukládání profilu:", error);
      alert("Došlo k chybě při ukládání profilu.");
    }
    setIsSaving(false);
  };

  if (isLoading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-white rounded-3xl p-8 shadow-sm animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto bg-slate-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl lg:text-4xl font-bold text-blue-900 mb-2">Můj profil</h1>
        <p className="text-gray-600 text-lg">Upravte své osobní údaje a role</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card className="bg-white rounded-3xl shadow-sm border-0">
            <CardHeader className="pb-6">
              <CardTitle className="flex items-center gap-3 text-xl font-bold text-blue-900">
                <UserIcon className="w-6 h-6" />
                Základní informace
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="jmeno" className="text-sm font-semibold text-gray-700 mb-2 block">
                    Celé jméno *
                  </Label>
                  <Input
                    id="jmeno"
                    value={formData.jmeno}
                    onChange={(e) => handleInputChange('jmeno', e.target.value)}
                    placeholder="Jan Novák"
                    className="rounded-xl border-gray-200"
                  />
                </div>

                <div>
                  <Label htmlFor="telefon" className="text-sm font-semibold text-gray-700 mb-2 block">
                    Telefon
                  </Label>
                  <Input
                    id="telefon"
                    value={formData.telefon}
                    onChange={(e) => handleInputChange('telefon', e.target.value)}
                    placeholder="+420 123 456 789"
                    className="rounded-xl border-gray-200"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="firma" className="text-sm font-semibold text-gray-700 mb-2 block">
                  Firma / Organizace
                </Label>
                <Input
                  id="firma"
                  value={formData.firma}
                  onChange={(e) => handleInputChange('firma', e.target.value)}
                  placeholder="ABC Development s.r.o."
                  className="rounded-xl border-gray-200"
                />
              </div>

              <div>
                <Label className="text-sm font-semibold text-gray-700 mb-4 block">
                  E-mail (nelze změnit)
                </Label>
                <Input
                  value={user?.email || ""}
                  disabled
                  className="rounded-xl border-gray-200 bg-gray-50 text-gray-500"
                />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white rounded-3xl shadow-sm border-0">
            <CardHeader className="pb-6">
              <CardTitle className="flex items-center gap-3 text-xl font-bold text-blue-900">
                <FileText className="w-6 h-6" />
                Představení
              </CardTitle>
              <p className="text-sm text-gray-600">
                Napište něco o sobě, svých zkušenostech nebo o tom, co hledáte.
              </p>
            </CardHeader>
            <CardContent>
              <Textarea
                id="predstaveni"
                value={formData.predstaveni}
                onChange={(e) => handleInputChange('predstaveni', e.target.value)}
                placeholder="Např. Jsem developer s 10 lety zkušeností v rezidenčním developmentu. Hledám investory pro nové projekty..."
                className="h-40 rounded-xl border-gray-200"
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="bg-white rounded-3xl shadow-sm border-0">
            <CardHeader className="pb-6">
              <CardTitle className="text-lg font-bold text-blue-900">
                Vaše role na tržišti
              </CardTitle>
              <p className="text-sm text-gray-600">
                Vyberte jednu nebo více rolí, které reprezentují vaše aktivity
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {dostupneRole.map((role) => (
                <div key={role} className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <Checkbox
                    id={role}
                    checked={formData.role_tags.includes(role)}
                    onCheckedChange={() => handleRoleToggle(role)}
                    className="h-5 w-5 border-2 border-gray-300 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                  >
                    <Check className="h-4 w-4 text-white" />
                  </Checkbox>
                  <Label htmlFor={role} className="font-medium text-gray-700 cursor-pointer flex-1">
                    {role}
                  </Label>
                </div>
              ))}
            </CardContent>
          </Card>

          {formData.role_tags.length > 0 && (
            <Card className="bg-blue-50 rounded-3xl border-blue-200">
              <CardContent className="p-6">
                <h3 className="font-semibold text-blue-900 mb-3">Vaše aktivní role:</h3>
                <div className="flex flex-wrap gap-2 mb-4">
                  {formData.role_tags.map((role) => (
                    <Badge key={role} className="bg-blue-100 text-blue-800 border-blue-300 px-3 py-1 rounded-full">
                      {role}
                    </Badge>
                  ))}
                </div>
                {userProfile?.je_overeny && (
                  <div className="flex items-center gap-2 text-green-700">
                    <Shield className="w-4 h-4" />
                    <span className="text-sm font-medium">Ověřený partner</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <div className="mt-8 flex justify-end">
        <Button
          onClick={handleSave}
          disabled={isSaving || !formData.jmeno.trim()}
          className="bg-blue-900 hover:bg-blue-800 text-white px-8 py-3 rounded-xl shadow-lg"
        >
          {isSaving ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              Ukládám...
            </>
          ) : (
            <>
              <Save className="w-5 h-5 mr-2" />
              Uložit profil
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
