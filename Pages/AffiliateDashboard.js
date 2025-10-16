import React, { useState, useEffect } from "react";
import { User, AffiliatePartner, UserProfile, Development_Project } from "@/entities/all";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Handshake, Users, Building2, Link as LinkIcon, PartyPopper } from "lucide-react";

export default function AffiliateDashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const [partnerInfo, setPartnerInfo] = useState(null);
  const [referredUsers, setReferredUsers] = useState([]);
  const [referredProjects, setReferredProjects] = useState([]);
  const navigate = useNavigate();
  
  const referralLinkBase = window.location.origin;

  useEffect(() => {
    const loadAndSetupPartner = async () => {
      try {
        const currentUser = await User.me();
        let partnerData = null;
        
        // Use created_by for reliable filtering
        const partners = await AffiliatePartner.filter({ created_by: currentUser.email });

        if (partners.length > 0) {
          partnerData = partners[0];
        } else {
          // If no partner record exists, create one automatically
          const referralCode = `${currentUser.email.split('@')[0]}${Math.floor(Math.random() * 1000)}`;
          partnerData = await AffiliatePartner.create({
            user_id: currentUser.id,
            user_email: currentUser.email,
            referral_code: referralCode,
            status: "pending",
          });
        }
        
        setPartnerInfo(partnerData);

        // Get Referred Users using the partner's referral code
        if (partnerData && partnerData.referral_code) {
            const allUserProfiles = await UserProfile.list();
            const myReferredUsers = allUserProfiles.filter(p => p.referred_by_affiliate_code === partnerData.referral_code);
            setReferredUsers(myReferredUsers);

            // Get Projects from Referred Users
            if (myReferredUsers.length > 0) {
                const referredUserEmails = myReferredUsers.map(u => u.user_email);
                const allProjects = await Development_Project.list();
                const myReferredProjects = allProjects.filter(p => referredUserEmails.includes(p.created_by));
                setReferredProjects(myReferredProjects);
            }
        }
      } catch (error) {
        console.error("Chyba při načítání dat pro portál:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadAndSetupPartner();
  }, []); 

  if (isLoading) {
    return (
      <div className="p-8 text-center flex items-center justify-center min-h-screen bg-slate-50">
          <div className="flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
              <p className="text-gray-600">Načítám partnerský portál...</p>
          </div>
      </div>
    );
  }

  const referralLink = partnerInfo ? `${referralLinkBase}${createPageUrl("Dashboard")}?ref=${partnerInfo.referral_code}` : "";

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto bg-slate-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl lg:text-4xl font-bold text-blue-900 mb-2">
          Partnerský Portál
        </h1>
        <p className="text-gray-600 text-lg">Váš přehled o referencích a provizích.</p>
      </div>

      <Card className="mb-8 bg-white rounded-3xl shadow-sm border-0">
        <CardHeader>
          <CardTitle className="text-xl font-bold text-blue-900 flex items-center gap-3">
            <LinkIcon className="w-6 h-6" /> Váš Unikátní Referenční Odkaz
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 mb-4">
            Sdílejte tento odkaz pro přivedení nových uživatelů. Každý, kdo se přes něj zaregistruje, bude přiřazen k vašemu účtu.
          </p>
          <div className="flex items-center gap-3 p-3 bg-gray-100 rounded-xl">
            <input type="text" readOnly value={referralLink} className="flex-grow bg-transparent outline-none text-blue-700 font-mono" />
            <Button onClick={() => navigator.clipboard.writeText(referralLink)}>
              Kopírovat
            </Button>
          </div>
           {partnerInfo?.status === 'pending' && (
             <div className="mt-4 p-4 bg-yellow-50 text-yellow-800 rounded-2xl border border-yellow-200">
                <p className="font-semibold">Váš účet čeká na schválení pro výplatu provizí. Již nyní však můžete přivádět nové uživatele a budou vám započítáni.</p>
             </div>
           )}
        </CardContent>
      </Card>
      
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <Card className="bg-white rounded-3xl shadow-sm border-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Přivedených uživatelů</CardTitle>
            <Users className="w-5 h-5 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-blue-900">{referredUsers.length}</div>
          </CardContent>
        </Card>
        <Card className="bg-white rounded-3xl shadow-sm border-0">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-500">Projektů od vašich uživatelů</CardTitle>
                <Building2 className="w-5 h-5 text-purple-500" />
            </CardHeader>
            <CardContent>
                <div className="text-4xl font-bold text-blue-900">{referredProjects.length}</div>
            </CardContent>
        </Card>
      </div>
      
      <Card className="bg-white rounded-3xl shadow-sm border-0">
        <CardHeader>
          <CardTitle className="text-xl font-bold text-blue-900">
            Přehled projektů od vašich uživatelů
          </CardTitle>
        </CardHeader>
        <CardContent>
            {referredProjects.length === 0 ? (
                <div className="text-center py-12">
                    <PartyPopper className="w-16 h-16 text-gray-300 mx-auto mb-6" />
                    <h3 className="text-xl font-semibold text-gray-700 mb-2">
                      Zatím žádné projekty od vámi přivedených uživatelů
                    </h3>
                    <p className="text-gray-500 max-w-lg mx-auto">
                      Začněte sdílet váš referenční odkaz a sledujte, jak se zde objeví projekty od nových developerů, které přivedete.
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b">
                                <th className="p-3 font-semibold">Název projektu</th>
                                <th className="p-3 font-semibold">Vlastník</th>
                                <th className="p-3 font-semibold">Stav provize</th>
                            </tr>
                        </thead>
                        <tbody>
                            {referredProjects.map(project => {
                                const owner = referredUsers.find(u => u.user_email === project.created_by);
                                return (
                                    <tr key={project.id} className="border-b hover:bg-gray-50">
                                        <td className="p-3 font-medium text-blue-800">{project.nazev_projektu}</td>
                                        <td className="p-3 text-gray-700">{owner?.jmeno || project.created_by}</td>
                                        <td className="p-3">
                                            <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                                                project.affiliate_activation_status === 'activated' ? 'bg-green-100 text-green-800' :
                                                project.affiliate_activation_status === 'pending_review' ? 'bg-yellow-100 text-yellow-800' :
                                                'bg-gray-100 text-gray-700'
                                            }`}>
                                                {project.affiliate_activation_status === 'activated' ? 'Aktivováno' :
                                                project.affiliate_activation_status === 'pending_review' ? 'Čeká na schválení' :
                                                'Neaktivní'}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}