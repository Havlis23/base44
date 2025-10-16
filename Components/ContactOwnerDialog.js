import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mail, Send } from "lucide-react";
import { SendEmail } from "@/integrations/Core";
import { User } from "@/entities/User";

export default function ContactOwnerDialog({ projekt, vlastnik }) {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const handleSendMessage = async () => {
    if (!message.trim()) {
      alert("Prosím napište zprávu před odesláním.");
      return;
    }

    setIsSending(true);
    try {
      const currentUser = await User.me();
      
      // Email majiteli projektu
      await SendEmail({
        to: vlastnik.email,
        subject: `Zájem o projekt: ${projekt.nazev_projektu}`,
        body: `Dobrý den,

uživatel ${currentUser.jmeno || currentUser.email} projevil zájem o váš projekt "${projekt.nazev_projektu}".

Zpráva od uživatele:
${message}

---
Kontaktní údaje:
Email: ${currentUser.email}
${currentUser.telefon ? `Telefon: ${currentUser.telefon}` : ''}
${currentUser.firma ? `Firma: ${currentUser.firma}` : ''}

---
Detail projektu: ${window.location.origin}/detail-projektu?id=${projekt.id}

S pozdravem,
Realitní Tržiště`
      });

      // Notifikační email pro admina
      await SendEmail({
        to: "Miroslav.gron@gmail.com",
        subject: `[Notifikace] Nová komunikace k projektu: ${projekt.nazev_projektu}`,
        body: `Byla zahájena komunikace k projektu.

Projekt: ${projekt.nazev_projektu}
Majitel projektu: ${vlastnik.jmeno || vlastnik.email} (${vlastnik.email})
Zájemce: ${currentUser.jmeno || currentUser.email} (${currentUser.email})

Zpráva:
${message}

---
Detail projektu: ${window.location.origin}/detail-projektu?id=${projekt.id}`
      });

      alert("Zpráva byla úspěšně odeslána!");
      setMessage("");
      setIsOpen(false);
    } catch (error) {
      console.error("Chyba při odesílání zprávy:", error);
      alert("Došlo k chybě při odesílání zprávy. Zkuste to prosím znovu.");
    }
    setIsSending(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-blue-900 hover:bg-blue-800 text-white rounded-2xl">
          <Mail className="w-5 h-5 mr-2" />
          Kontaktovat majitele
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-blue-900">
            Kontaktovat majitele projektu
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            Napište zprávu majiteli projektu "{projekt.nazev_projektu}"
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="message" className="text-sm font-semibold text-gray-700">
              Vaše zpráva
            </Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Dobrý den, mám zájem o váš projekt..."
              className="h-40 rounded-xl border-gray-200"
            />
          </div>
          <div className="bg-blue-50 p-4 rounded-xl">
            <p className="text-sm text-gray-700">
              <strong>Kontaktuje se:</strong> {vlastnik.jmeno || vlastnik.email}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Vaše kontaktní údaje budou automaticky přiloženy ke zprávě.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
            disabled={isSending}
            className="rounded-xl"
          >
            Zrušit
          </Button>
          <Button
            onClick={handleSendMessage}
            disabled={isSending || !message.trim()}
            className="bg-blue-900 hover:bg-blue-800 text-white rounded-xl"
          >
            {isSending ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Odesílám...
              </>
            ) : (
              <>
                <Send className="w-5 h-5 mr-2" />
                Odeslat zprávu
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}