
import React, { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UploadFile } from "@/integrations/Core";
import { Upload, X, Save, ArrowLeft, Image as ImageIcon, Trash2, File as FileIcon, Paperclip, CalendarIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cs } from 'date-fns/locale';

const faze = ["Příprava", "Plánování", "Výstavba", "Dokončeno", "Prodej"];
const typyProjektu = ["Rezidenční", "Komerční", "Smíšený", "Průmyslový"];
const typyNabidek = ["Prodej", "Hledám financování", "Hledám subdodavatele", "Realizovat projekt", "Hledám vlastní zdroje"];
const typyJednotek = ["Byty/BJ/Apartmány", "Rodinné domy", "Jiné"];
const subjektyInfo = ["Zadavatel", "Není zveřejněno", "Prozatím není", "Jiný (specifikovat)"];
const kraje = [
  "Hlavní město Praha",
  "Středočeský kraj",
  "Jihočeský kraj",
  "Plzeňský kraj",
  "Karlovarský kraj",
  "Ústecký kraj",
  "Liberecký kraj",
  "Královéhradecký kraj",
  "Pardubický kraj",
  "Vysočina",
  "Jihomoravský kraj",
  "Olomoucký kraj",
  "Zlínský kraj",
  "Moravskoslezský kraj"
];

const formatCurrencyForDisplay = (value) => {
  if (value === null || value === undefined || value === '') return '';
  const num = Number(value);
  if (isNaN(num)) return ''; // Handle cases where value might not be a valid number string
  return new Intl.NumberFormat('cs-CZ').format(num);
};

const parseCurrency = (value) => {
  if (typeof value !== 'string') return String(value); // Ensure it's a string for replace
  return value.replace(/\s/g, '');
};

const NumberInput = ({ value, onChange, ...props }) => {
  const [displayValue, setDisplayValue] = useState(formatCurrencyForDisplay(value));

  useEffect(() => {
    // Only update displayValue if the numeric value of `value` prop changes
    // or if the prop `value` itself changes from null/undefined to a number
    const currentRawValue = parseCurrency(displayValue);
    const newRawValue = parseCurrency(value);
    if (newRawValue !== currentRawValue) {
      setDisplayValue(formatCurrencyForDisplay(value));
    }
  }, [value, displayValue]); // Add displayValue to dependencies to avoid stale closures with raw value check

  const handleChange = (e) => {
    const rawInput = e.target.value;
    // Allow empty string and valid numbers
    if (rawInput === '' || /^\d+(\s\d{3})*$/.test(rawInput)) {
      setDisplayValue(rawInput);
      onChange(parseCurrency(rawInput)); // Pass the parsed raw number to parent
    } else {
      // If the input doesn't match the expected format (e.g., includes non-digits after formatting),
      // we only want to update the displayValue if it's still a valid number or empty.
      // This prevents issues where user types '1000' and it becomes '1 000', then user tries to type '1000a'.
      // If the parsed value is a number, we can format it, otherwise keep the raw input for a moment
      // to allow user to backspace, then re-evaluate on next change.
      const parsed = parseCurrency(rawInput);
      if (!isNaN(parseFloat(parsed)) && isFinite(parsed)) {
        // if it's a number, update both
        setDisplayValue(formatCurrencyForDisplay(parsed));
        onChange(parsed);
      } else if (rawInput === '') {
        // allow clearing
        setDisplayValue('');
        onChange('');
      } else {
        // do not update if it's not a number or empty, and not matching current pattern
        // this keeps the invalid character from being shown in the formatted input
        // and keeps the internal state consistent.
        // For example, if value is "1 000" and user types "a", displayValue should remain "1 000"
        // but the internal state should also not change (which onChange would handle)
      }
    }
  };

  return <Input type="text" value={displayValue} onChange={handleChange} {...props} />;
};


export default function ProjectForm({ projekt, onSave, onCancel, onDelete, isSaving, isDeleting }) {
  const [formData, setFormData] = useState({
    nazev_projektu: projekt?.nazev_projektu || "",
    kraj: projekt?.kraj || "",
    lokalita: projekt?.lokalita || "",
    adresa: projekt?.adresa || "",
    faze_projektu: projekt?.faze_projektu || "",
    typ_projektu: projekt?.typ_projektu || "",
    popis: projekt?.popis || "",
    vizualizace: projekt?.vizualizace || [],
    dokumentace: projekt?.dokumentace || [], // New field for documents
    planovane_dokonceni: projekt?.planovane_dokonceni ? new Date(projekt.planovane_dokonceni) : null,
    typ_nabidky: projekt?.typ_nabidky || "",
    cena_projektu: projekt?.cena_projektu ? String(projekt.cena_projektu) : "", // Store as string for NumberInput
    potrebna_castka: projekt?.potrebna_castka ? String(projekt.potrebna_castka) : "", // Store as string for NumberInput
    nabizene_zhodnoceni: projekt?.nabizene_zhodnoceni || "",
    specifikace_potreby: projekt?.specifikace_potreby || "",
    typ_jednotek: projekt?.typ_jednotek || "",
    pocet_jednotek: projekt?.pocet_jednotek || "",
    popis_jednotek: projekt?.popis_jednotek || "",
    developer_info: projekt?.developer_info || "Zadavatel",
    developer_custom_name: projekt?.developer_custom_name || "",
    stavebnik_info: projekt?.stavebnik_info || "Zadavatel",
    stavebnik_custom_name: projekt?.stavebnik_custom_name || "",
  });
  
  const [datumNezname, setDatumNezname] = useState(!projekt?.planovane_dokonceni);

  const [uploadingImages, setUploadingImages] = useState([]);
  const [uploadingDocs, setUploadingDocs] = useState([]); // New state for document uploads
  const imageInputRef = useRef(null);
  const docInputRef = useRef(null); // New ref for document input

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };
  
  const handleNumericChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = async (e, type) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    if (type === 'image') setUploadingImages(prev => [...prev, ...files.map(f => f.name)]);
    if (type === 'doc') setUploadingDocs(prev => [...prev, ...files.map(f => f.name)]);

    try {
      const uploadPromises = files.map(file => UploadFile({ file }));
      const results = await Promise.all(uploadPromises);
      
      const newUrls = results.map(result => result.file_url);

      if (type === 'image') {
        setFormData(prev => ({
          ...prev,
          vizualizace: [...prev.vizualizace, ...newUrls]
        }));
      }
      if (type === 'doc') {
        setFormData(prev => ({
          ...prev,
          dokumentace: [...prev.dokumentace, ...newUrls]
        }));
      }
    } catch (error) {
      console.error(`Chyba při nahrávání souborů:`, error);
      alert(`Došlo k chybě při nahrávání souborů.`);
    } finally {
      if (type === 'image') {
        setUploadingImages([]);
        if (imageInputRef.current) imageInputRef.current.value = "";
      }
      if (type === 'doc') {
        setUploadingDocs([]);
        if (docInputRef.current) docInputRef.current.value = "";
      }
    }
  };

  const removeFile = (indexToRemove, type) => {
    setFormData(prev => ({
      ...prev,
      [type]: prev[type].filter((_, index) => index !== indexToRemove)
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const dataToSave = {
      ...formData,
      cena_projektu: formData.cena_projektu ? parseFloat(parseCurrency(String(formData.cena_projektu))) : null,
      potrebna_castka: formData.potrebna_castka ? parseFloat(parseCurrency(String(formData.potrebna_castka))) : null,
      nabizene_zhodnoceni: formData.nabizene_zhodnoceni ? parseFloat(formData.nabizene_zhodnoceni) : null,
      pocet_jednotek: formData.pocet_jednotek ? parseInt(formData.pocet_jednotek, 10) : null,
      planovane_dokonceni: datumNezname || !formData.planovane_dokonceni ? null : formData.planovane_dokonceni.toISOString(),
      // Ensure custom names are only saved if "Jiný (specifikovat)" is selected
      developer_custom_name: formData.developer_info === "Jiný (specifikovat)" ? formData.developer_custom_name : "",
      stavebnik_custom_name: formData.stavebnik_info === "Jiný (specifikovat)" ? formData.stavebnik_custom_name : "",
    };
    
    onSave(dataToSave);
  };
  
  const renderFinancialFields = () => {
    switch(formData.typ_nabidky) {
      case 'Prodej':
        return (
          <div>
            <Label htmlFor="cena_projektu" className="text-sm font-semibold text-gray-700 mb-2 block">Cena projektu (Kč)</Label>
            <NumberInput id="cena_projektu" value={formData.cena_projektu} onChange={(val) => handleNumericChange('cena_projektu', val)} placeholder="30 000 000" className="rounded-xl border-gray-200" />
          </div>
        );
      case 'Hledám financování':
      case 'Hledám vlastní zdroje':
        return (
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="potrebna_castka" className="text-sm font-semibold text-gray-700 mb-2 block">Částka (Kč)</Label>
              <NumberInput id="potrebna_castka" value={formData.potrebna_castka} onChange={(val) => handleNumericChange('potrebna_castka', val)} placeholder="10 000 000" className="rounded-xl border-gray-200" />
            </div>
            <div>
              <Label htmlFor="nabizene_zhodnoceni" className="text-sm font-semibold text-gray-700 mb-2 block">Nabízené zhodnocení (%)</Label>
              <Input id="nabizene_zhodnoceni" type="number" value={formData.nabizene_zhodnoceni} onChange={(e) => handleInputChange('nabizene_zhodnoceni', e.target.value)} placeholder="10" className="rounded-xl border-gray-200" />
            </div>
          </div>
        );
      case 'Hledám subdodavatele':
      case 'Realizovat projekt':
        return (
          <div>
            <Label htmlFor="specifikace_potreby" className="text-sm font-semibold text-gray-700 mb-2 block">Popis potřeby</Label>
            <Textarea id="specifikace_potreby" value={formData.specifikace_potreby} onChange={(e) => handleInputChange('specifikace_potreby', e.target.value)} placeholder="Hledáme generálního dodavatele stavby..." className="rounded-xl border-gray-200" />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Základní informace */}
      <Card className="bg-white rounded-3xl shadow-sm border-0">
        <CardHeader><CardTitle className="text-xl font-bold text-blue-900">Základní informace</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label htmlFor="nazev" className="text-sm font-semibold text-gray-700 mb-2 block">Název projektu *</Label>
            <Input id="nazev" value={formData.nazev_projektu} onChange={(e) => handleInputChange('nazev_projektu', e.target.value)} placeholder="Rezidenční park Vinohrady" className="rounded-xl border-gray-200" required />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2 block">Kraj *</Label>
              <Select value={formData.kraj} onValueChange={(value) => handleInputChange('kraj', value)} required>
                <SelectTrigger className="rounded-xl border-gray-200"><SelectValue placeholder="Vyberte kraj" /></SelectTrigger>
                <SelectContent>
                  {kraje.map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="lokalita" className="text-sm font-semibold text-gray-700 mb-2 block">Město / Lokalita *</Label>
              <Input id="lokalita" value={formData.lokalita} onChange={(e) => handleInputChange('lokalita', e.target.value)} placeholder="Praha, Brno, Ostrava..." className="rounded-xl border-gray-200" required />
            </div>
          </div>

          <div>
            <Label htmlFor="adresa" className="text-sm font-semibold text-gray-700 mb-2 block">Adresa projektu (volitelné)</Label>
            <Input id="adresa" value={formData.adresa} onChange={(e) => handleInputChange('adresa', e.target.value)} placeholder="Vinohradská 123, Praha 2" className="rounded-xl border-gray-200" />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2 block">Fáze projektu *</Label>
              <Select value={formData.faze_projektu} onValueChange={(value) => handleInputChange('faze_projektu', value)} required>
                <SelectTrigger className="rounded-xl border-gray-200"><SelectValue placeholder="Vyberte fázi" /></SelectTrigger>
                <SelectContent>
                  {faze.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2 block">Typ projektu</Label>
              <Select value={formData.typ_projektu} onValueChange={(value) => handleInputChange('typ_projektu', value)}>
                <SelectTrigger className="rounded-xl border-gray-200"><SelectValue placeholder="Vyberte typ" /></SelectTrigger>
                <SelectContent>
                  {typyProjektu.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div>
            <Label htmlFor="planovane_dokonceni" className="text-sm font-semibold text-gray-700 mb-2 block">Plánované dokončení</Label>
            <div className="flex items-center gap-4">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={`w-full justify-start text-left font-normal rounded-xl border-gray-200 ${!formData.planovane_dokonceni && "text-muted-foreground"} ${datumNezname ? "opacity-50 cursor-not-allowed" : ""}`}
                    disabled={datumNezname}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.planovane_dokonceni && !datumNezname ? format(formData.planovane_dokonceni, "PPP", { locale: cs }) : <span>Vyberte datum</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.planovane_dokonceni}
                    onSelect={(date) => {
                      handleInputChange('planovane_dokonceni', date);
                      if (datumNezname) setDatumNezname(false); // If "Not known" was checked, uncheck it when a date is selected
                    }}
                    initialFocus
                    locale={cs}
                    captionLayout="dropdown-buttons"
                    fromYear={new Date().getFullYear()}
                    toYear={new Date().getFullYear() + 20}
                  />
                </PopoverContent>
              </Popover>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="datum_nezname" 
                  checked={datumNezname} 
                  onCheckedChange={(checked) => {
                    setDatumNezname(checked);
                    if (checked) {
                      handleInputChange('planovane_dokonceni', null); // Clear date when "Not known" is checked
                    }
                  }} 
                />
                <Label htmlFor="datum_nezname" className="text-sm font-medium text-gray-700 whitespace-nowrap">Není známo</Label>
              </div>
            </div>
          </div>

          <div><Label htmlFor="popis" className="text-sm font-semibold text-gray-700 mb-2 block">Popis projektu</Label><Textarea id="popis" value={formData.popis} onChange={(e) => handleInputChange('popis', e.target.value)} placeholder="Detailní popis projektu..." className="h-32 rounded-xl border-gray-200" /></div>
        </CardContent>
      </Card>

      {/* Jednotky */}
      <Card className="bg-white rounded-3xl shadow-sm border-0">
        <CardHeader><CardTitle className="text-xl font-bold text-blue-900">Jednotky</CardTitle></CardHeader>
        <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label className="text-sm font-semibold text-gray-700 mb-2 block">Typ jednotek</Label>
                <Select value={formData.typ_jednotek} onValueChange={(value) => handleInputChange('typ_jednotek', value)}>
                  <SelectTrigger className="rounded-xl border-gray-200"><SelectValue placeholder="Vyberte typ jednotek" /></SelectTrigger>
                  <SelectContent>
                    {typyJednotek.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="pocet_jednotek" className="text-sm font-semibold text-gray-700 mb-2 block">Počet jednotek</Label>
                <Input id="pocet_jednotek" type="number" value={formData.pocet_jednotek} onChange={(e) => handleInputChange('pocet_jednotek', e.target.value)} placeholder="45" className="rounded-xl border-gray-200" />
              </div>
            </div>
            {formData.typ_jednotek === 'Jiné' && (
              <div>
                <Label htmlFor="popis_jednotek" className="text-sm font-semibold text-gray-700 mb-2 block">Vlastní popis jednotek</Label>
                <Input id="popis_jednotek" value={formData.popis_jednotek} onChange={(e) => handleInputChange('popis_jednotek', e.target.value)} placeholder="Např. komerční prostory, sklady..." className="rounded-xl border-gray-200" />
              </div>
            )}
        </CardContent>
      </Card>

      {/* Finanční údaje */}
      <Card className="bg-white rounded-3xl shadow-sm border-0">
        <CardHeader><CardTitle className="text-xl font-bold text-blue-900">Finanční údaje</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label className="text-sm font-semibold text-gray-700 mb-2 block">Hledáte / Nabízíte *</Label>
            <Select value={formData.typ_nabidky} onValueChange={(value) => handleInputChange('typ_nabidky', value)} required>
              <SelectTrigger className="rounded-xl border-gray-200"><SelectValue placeholder="Vyberte typ nabídky" /></SelectTrigger>
              <SelectContent>
                {typyNabidek.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {renderFinancialFields()}
        </CardContent>
      </Card>
      
      {/* Subjekty projektu */}
      <Card className="bg-white rounded-3xl shadow-sm border-0">
        <CardHeader><CardTitle className="text-xl font-bold text-blue-900">Subjekty projektu</CardTitle></CardHeader>
        <CardContent className="space-y-6">
            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2 block">Developer</Label>
              <Select value={formData.developer_info} onValueChange={(value) => handleInputChange('developer_info', value)}>
                <SelectTrigger className="rounded-xl border-gray-200"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {subjektyInfo.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              {formData.developer_info === "Jiný (specifikovat)" && (
                <div className="mt-3">
                  <Input 
                    id="developer_custom_name"
                    value={formData.developer_custom_name}
                    onChange={(e) => handleInputChange('developer_custom_name', e.target.value)}
                    placeholder="Zadejte jméno developera"
                    className="rounded-xl border-gray-200"
                  />
                </div>
              )}
            </div>
            <div>
              <Label className="text-sm font-semibold text-gray-700 mb-2 block">Stavebník</Label>
              <Select value={formData.stavebnik_info} onValueChange={(value) => handleInputChange('stavebnik_info', value)}>
                <SelectTrigger className="rounded-xl border-gray-200"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {subjektyInfo.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              {formData.stavebnik_info === "Jiný (specifikovat)" && (
                <div className="mt-3">
                  <Input 
                    id="stavebnik_custom_name"
                    value={formData.stavebnik_custom_name}
                    onChange={(e) => handleInputChange('stavebnik_custom_name', e.target.value)}
                    placeholder="Zadejte jméno stavebníka"
                    className="rounded-xl border-gray-200"
                  />
                </div>
              )}
            </div>
            <div>
                <Label className="text-sm font-semibold text-gray-700 mb-2 block">Kontaktní osoba</Label>
                <p className="p-3 bg-gray-100 rounded-xl text-gray-600">Zadavatel (Vy)</p>
            </div>
        </CardContent>
      </Card>

      {/* Vizualizace */}
      <Card className="bg-white rounded-3xl shadow-sm border-0">
        <CardHeader>
          <CardTitle className="text-xl font-bold text-blue-900">Vizualizace a obrázky</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div 
            className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:border-blue-300 transition-colors cursor-pointer"
            onClick={() => imageInputRef.current?.click()}
          >
            <input ref={imageInputRef} type="file" multiple accept="image/*" onChange={(e) => handleFileUpload(e, 'image')} className="hidden" />
            <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              Nahrajte obrázky projektu
            </h3>
            <p className="text-gray-500">
              Klikněte zde nebo přetáhněte obrázky (JPG, PNG)
            </p>
          </div>

          {uploadingImages.length > 0 && (
            <div className="space-y-2">
              {uploadingImages.map((fileName, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl">
                  <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm text-blue-800">Nahrávám {fileName}...</span>
                </div>
              ))}
            </div>
          )}

          {formData.vizualizace.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {formData.vizualizace.map((url, index) => (
                <div key={index} className="relative group">
                  <img
                    src={url}
                    alt={`Vizualizace ${index + 1}`}
                    className="w-full h-32 object-cover rounded-xl"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 w-8 h-8 opacity-0 group-hover:opacity-100 transition-opacity rounded-full"
                    onClick={() => removeFile(index, 'vizualizace')}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dokumentace */}
      <Card className="bg-white rounded-3xl shadow-sm border-0">
        <CardHeader>
          <CardTitle className="text-xl font-bold text-blue-900">Projektová dokumentace</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:border-blue-300 transition-colors cursor-pointer"
            onClick={() => docInputRef.current?.click()}
          >
            <input ref={docInputRef} type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.txt" onChange={(e) => handleFileUpload(e, 'doc')} className="hidden" />
            <Paperclip className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              Nahrajte dokumenty
            </h3>
            <p className="text-gray-500">
              Klikněte zde nebo přetáhněte soubory (PDF, DOCX, XLSX, TXT)
            </p>
          </div>

          {uploadingDocs.length > 0 && (
            <div className="space-y-2">
              {uploadingDocs.map((fileName, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl">
                  <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm text-blue-800">Nahrávám {fileName}...</span>
                </div>
              ))}
            </div>
          )}

          {formData.dokumentace.length > 0 && (
            <div className="space-y-3">
              {formData.dokumentace.map((url, index) => {
                const fileName = url.split('/').pop().split('?')[0];
                return (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <FileIcon className="w-5 h-5 text-gray-500" />
                      <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-blue-600 hover:underline truncate">
                        {decodeURIComponent(fileName)}
                      </a>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="w-8 h-8 rounded-full text-gray-500 hover:bg-red-100 hover:text-red-600"
                      onClick={() => removeFile(index, 'dokumentace')}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Akce */}
      <div className="flex justify-between items-center gap-3 sticky bottom-0 py-4 bg-slate-50/80 backdrop-blur-sm">
        <div>
          {onDelete && (
            <Button
              type="button"
              variant="destructive"
              onClick={onDelete}
              disabled={isSaving || isDeleting}
              className="py-3 rounded-2xl px-6"
            >
              {isDeleting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div> Mazání...
                </>
              ) : (
                <>
                  <Trash2 className="w-5 h-5 mr-2" /> Smazat
                </>
              )}
            </Button>
          )}
        </div>
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSaving || isDeleting}
            className="border-gray-200 text-gray-700 py-3 rounded-2xl px-6"
          >
            <ArrowLeft className="w-5 h-5 mr-2" /> Zrušit
          </Button>
          <Button
            type="submit"
            disabled={isSaving || isDeleting || !formData.nazev_projektu || !formData.kraj || !formData.lokalita || !formData.faze_projektu || !formData.typ_nabidky}
            className="bg-blue-900 hover:bg-blue-800 text-white py-3 rounded-2xl shadow-lg px-8"
          >
            {isSaving ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div> Ukládám...
              </>
            ) : (
              <>
                <Save className="w-5 h-5 mr-2" /> {projekt ? 'Uložit změny' : 'Vytvořit projekt'}
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
