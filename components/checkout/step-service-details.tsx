"use client";

import { useTranslation } from "@/contexts/i18n-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  ArrowRight, ArrowLeft, MapPin, Plane, Luggage, MessageSquare,
  CheckCircle2, AlertCircle, Trash2, Plus, ArrowLeftRight, RefreshCw,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isNightTime } from "@/lib/pricing";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface StepServiceDetailsProps {
  items: any[];
  updateItem: (id: number, fields: any) => void;
  updateAllItems?: (fields: any) => void;
  onNext: () => void;
  onBack: () => void;
  errors: Record<string, string>;
  activeItemIndex?: number;
  setActiveItemIndex?: (idx: number) => void;
  onRemoveItem?: (id: number | string) => void;
  onAddService?: () => void;
  onAddReturn?: (sourceItem: any) => void;
}

/** Returns true if the item has enough data to be considered "complete" */
function isItemComplete(item: any): boolean {
  if (!item) return false;
  const isEvent = Boolean(item.isEvent);
  if (!isEvent) {
    if (!item.pickupAddress?.trim()) return false;
    if (!item.dropoffAddress?.trim()) return false;
  }
  if (!item.date || !item.time) return false;
  return true;
}

export function StepServiceDetails({
  items,
  updateItem,
  updateAllItems,
  onNext,
  onBack,
  errors,
  activeItemIndex = 0,
  setActiveItemIndex,
  onRemoveItem,
  onAddService,
  onAddReturn,
}: StepServiceDetailsProps) {
  const { locale } = useTranslation();
  const [useSameInfo, setUseSameInfo] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<any | null>(null);

  const texts = {
    es: {
      title: "Detalles del Servicio",
      subtitle: "Completa la información exacta para cada reserva",
      pickup: "Dirección de Recogida",
      pickupPlaceholder: "Ej: Terminal 2E, Aeropuerto CDG",
      pickupHint: "Indica hotel, terminal o dirección exacta de recogida",
      dropoff: "Dirección de Destino",
      dropoffPlaceholder: "Ej: Hotel o dirección en París",
      dropoffHint: "Indica hotel, dirección exacta o destino de llegada",
      quotedRoute: "Zona cotizada:",
      flight: "Número de Vuelo o Tren",
      flightHint: "(Si no aplica, escribe N/A)",
      luggage23: "Maletas de 23kg",
      luggage10: "Maletas de 10kg",
      requests: "Solicitudes Especiales",
      requestsPlaceholder: "Ej: Silla de bebé, parada extra...",
      next: "Ir a pagar",
      nextItem: "Siguiente Servicio",
      back: "Volver",
      useSameInfo: "Misma información para todos los servicios",
      useSameInfoDesc: "Aplica pasajeros, niños y solicitudes a todos los servicios. Fechas, horas, maletas y número de vuelo se configuran individualmente.",
      addService: "Añadir Servicio",
      addReturn: "Reservar Regreso",
      removeService: "Eliminar este servicio",
      removeTour: "Eliminar este tour",
      removeEvent: "Eliminar este evento",
      deleteConfirmTitle: "¿Eliminar servicio de la reserva?",
      deleteConfirmDesc: "¿Estás seguro de que deseas eliminar este servicio de tu reserva? El total se actualizará automáticamente.",
      cancel: "Cancelar",
      confirmDelete: "Sí, eliminar",
      complete: "Completo",
      missingInfo: "Falta info",
      service: "Servicio",
      transfer: "Traslado",
      tour: "Tour",
      passengers: "Pasajeros",
      children: "Niños",
      childrenAges: "Edades de los niños",
      childrenAgesPlaceholder: "Ej: 2 niños de 3 y 7 años",
      date: "Fecha",
      time: "Hora",
      applyToAll: "Copiar esta info a todos",
      returnBadge: "Regreso",
      sameForEveryoneBadge: "= Misma info para todos",
      event: "Evento",
      eventFixedDate: "Fecha fija del evento (no editable)",
      eventFixedTime: "Hora fija del evento",
      eventAvailableSpots: "Cupos disponibles:",
      eventSoldOut: "Evento agotado",
    },
    en: {
      title: "Service Details",
      subtitle: "Complete the exact information for each booking",
      pickup: "Pickup Address",
      pickupPlaceholder: "Ex: Terminal 2E, CDG Airport",
      pickupHint: "Provide hotel, terminal or exact pickup address",
      dropoff: "Drop-off Address",
      dropoffPlaceholder: "Ex: Hotel or address in Paris",
      dropoffHint: "Provide hotel, exact address or arrival destination",
      quotedRoute: "Quoted zone:",
      flight: "Flight or Train Number",
      flightHint: "(If not applicable, write N/A)",
      luggage23: "23kg Suitcases",
      luggage10: "10kg Suitcases",
      requests: "Special Requests",
      requestsPlaceholder: "Ex: Baby seat, extra stop...",
      next: "Go to payment",
      nextItem: "Next Service",
      back: "Back",
      useSameInfo: "Same information for all services",
      useSameInfoDesc: "Applies passengers, children and requests to all services. Dates, times, luggage and flight numbers are set individually.",
      addService: "Add Service",
      addReturn: "Book Return",
      removeService: "Remove this service",
      removeTour: "Remove this tour",
      removeEvent: "Remove this event",
      deleteConfirmTitle: "Remove service from booking?",
      deleteConfirmDesc: "Are you sure you want to remove this service from your booking? The total will update automatically.",
      cancel: "Cancel",
      confirmDelete: "Yes, remove",
      complete: "Complete",
      missingInfo: "Missing info",
      service: "Service",
      transfer: "Transfer",
      tour: "Tour",
      passengers: "Passengers",
      children: "Children",
      childrenAges: "Children's ages",
      childrenAgesPlaceholder: "Ex: 2 children aged 3 and 7",
      date: "Date",
      time: "Time",
      applyToAll: "Copy this info to all",
      returnBadge: "Return",
      sameForEveryoneBadge: "= Same info for all",
      event: "Event",
      eventFixedDate: "Fixed event date (not editable)",
      eventFixedTime: "Fixed event time",
      eventAvailableSpots: "Available spots:",
      eventSoldOut: "Event sold out",
    },
    fr: {
      title: "Détails du Service",
      subtitle: "Complétez les informations exactes pour chaque réservation",
      pickup: "Adresse de Prise en Charge",
      pickupPlaceholder: "Ex : Terminal 2E, Aéroport CDG",
      pickupHint: "Indiquez l'hôtel, le terminal ou l'adresse exacte de prise en charge",
      dropoff: "Adresse de Destination",
      dropoffPlaceholder: "Ex : Hôtel ou adresse à Paris",
      dropoffHint: "Indiquez l'hôtel, l'adresse exacte ou le lieu de dépose",
      quotedRoute: "Zone cotée :",
      flight: "Numéro de Vol ou de Train",
      flightHint: "(Si non applicable, écrivez N/A)",
      luggage23: "Valises de 23kg",
      luggage10: "Valises de 10kg",
      requests: "Demandes Spéciales",
      requestsPlaceholder: "Ex: Siège bébé, arrêt supplémentaire...",
      next: "Aller au paiement",
      nextItem: "Service Suivant",
      back: "Retour",
      useSameInfo: "Mêmes informations pour tous les services",
      useSameInfoDesc: "Applique les passagers, enfants et demandes à tous les services. Les dates, heures, bagages et numéros de vol sont configurés individuellement.",
      addService: "Ajouter un Service",
      addReturn: "Réserver Retour",
      removeService: "Supprimer ce service",
      removeTour: "Supprimer ce tour",
      removeEvent: "Supprimer cet événement",
      deleteConfirmTitle: "Supprimer le service de la réservation ?",
      deleteConfirmDesc: "Êtes-vous sûr de vouloir supprimer ce service de votre réservation ? Le montant total sera mis à jour automatiquement.",
      cancel: "Annuler",
      confirmDelete: "Oui, supprimer",
      complete: "Complet",
      missingInfo: "Info manquante",
      service: "Service",
      transfer: "Transfert",
      tour: "Tour",
      passengers: "Passagers",
      children: "Enfants",
      childrenAges: "Âges des enfants",
      childrenAgesPlaceholder: "Ex: 2 enfants de 3 et 7 ans",
      date: "Date",
      time: "Heure",
      applyToAll: "Copier cette info vers tous",
      returnBadge: "Retour",
      sameForEveryoneBadge: "= Même info pour tous",
      event: "Événement",
      eventFixedDate: "Date fixe de l'événement (non modifiable)",
      eventFixedTime: "Heure fixe de l'événement",
      eventAvailableSpots: "Places disponibles :",
      eventSoldOut: "Événement complet",
    },
  }[locale] || {
    title: "Detalles del Servicio",
    subtitle: "Completa la información exacta para cada reserva",
    pickup: "Dirección de Recogida",
    pickupPlaceholder: "Ej: Terminal 2E, Aeropuerto CDG",
    pickupHint: "Indica hotel, terminal o dirección exacta de recogida",
    dropoff: "Dirección de Destino",
    dropoffPlaceholder: "Ej: Hotel o dirección en París",
    dropoffHint: "Indica hotel, dirección exacta o destino de llegada",
    quotedRoute: "Zona cotizada:",
    flight: "Número de Vuelo o Tren",
    flightHint: "(Si no aplica, escribe N/A)",
    luggage23: "Maletas de 23kg",
    luggage10: "Maletas de 10kg",
    requests: "Solicitudes Especiales",
    requestsPlaceholder: "Ej: Silla de bebé, parada extra...",
    next: "Ir a pagar",
    nextItem: "Siguiente Servicio",
    back: "Volver",
    useSameInfo: "Misma información para todos los servicios",
    useSameInfoDesc: "Aplica pasajeros, niños y solicitudes a todos los servicios. Fechas, horas, maletas y número de vuelo se configuran individualmente.",
    addService: "Añadir Servicio",
    addReturn: "Reservar Regreso",
    removeService: "Eliminar este servicio",
    removeTour: "Eliminar este tour",
    removeEvent: "Eliminar este evento",
    deleteConfirmTitle: "¿Eliminar servicio de la reserva?",
    deleteConfirmDesc: "¿Estás seguro de que deseas eliminar este servicio de tu reserva? El total se actualizará automáticamente.",
    cancel: "Cancelar",
    confirmDelete: "Sí, eliminar",
    complete: "Completo",
    missingInfo: "Falta info",
    service: "Servicio",
    transfer: "Traslado",
    tour: "Tour",
    event: "Evento",
    passengers: "Pasajeros",
    children: "Niños",
    childrenAges: "Edades de los niños",
    childrenAgesPlaceholder: "Ej: 2 niños de 3 y 7 años",
    date: "Fecha",
    time: "Hora",
    applyToAll: "Copiar esta info a todos",
    returnBadge: "Regreso",
    sameForEveryoneBadge: "= Misma info para todos",
  };

  const item = items[activeItemIndex] ?? items[0];
  const idx = activeItemIndex;
  const isFirstItem = activeItemIndex === 0;
  const isLastItem = activeItemIndex === items.length - 1;
  const canAddReturn = item?.tipo === "traslado" && !item?.isReturn;

  // Calculate outbound/main transfer date and luggage minimums for return transfers
  const todayStr = new Date().toISOString().split("T")[0];
  const mainTransfer = items.find((it) => it.tipo === "traslado" && !it.isReturn) || items[0];
  const isReturnItem = !!item?.isReturn;
  const mainTransferDate = (mainTransfer?.date || mainTransfer?.fecha || todayStr).slice(0, 10);
  const minDate = isReturnItem && mainTransferDate > todayStr ? mainTransferDate : todayStr;
  const minLuggage23 = isReturnItem ? Number(mainTransfer?.luggage23kg || 0) : 0;
  const minLuggage10 = isReturnItem ? Number(mainTransfer?.luggage10kg || 0) : 0;

  const handleUpdate = (fields: any) => {
    const isIndependentField = 
      fields.date !== undefined || 
      fields.fecha !== undefined || 
      fields.time !== undefined || 
      fields.hora !== undefined ||
      fields.luggage23kg !== undefined ||
      fields.luggage10kg !== undefined ||
      fields.flightNumber !== undefined ||
      fields.pickupAddress !== undefined ||
      fields.dropoffAddress !== undefined;

    if (useSameInfo && updateAllItems && !isIndependentField) {
      updateAllItems(fields);
    } else {
      updateItem(item.id, fields);
    }
  };

  const handleApplyToAll = () => {
    if (!updateAllItems) return;
    updateAllItems({
      passengers: item.passengers,
      ninos: item.ninos,
      ninosMenores9: item.ninosMenores9,
      specialRequests: item.specialRequests,
    });
  };

  const handleNextClick = () => {
    if (setActiveItemIndex && activeItemIndex < items.length - 1) {
      setActiveItemIndex(activeItemIndex + 1);
    } else {
      onNext();
    }
  };

  if (!item) return null;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
      {/* Title */}
      <div className="space-y-1">
        <h2 className="text-3xl font-bold text-[#4A0E0E]">{texts.title}</h2>
        <p className="text-muted-foreground text-sm">{texts.subtitle}</p>
      </div>

      {/* ─── Service tab navigation ─── */}
      {items.length > 1 && (
        <div className="space-y-3">
          {/* Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {items.map((it, i) => {
              const complete = isItemComplete(it);
              const isActive = i === activeItemIndex;
              return (
                <button
                  key={it.id || i}
                  onClick={() => setActiveItemIndex?.(i)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border-2",
                    isActive
                      ? "bg-[#4A0E0E] text-white border-[#4A0E0E] shadow-md"
                      : "bg-white text-[#4A0E0E]/70 border-[#4A0E0E]/20 hover:border-[#4A0E0E]/50"
                  )}
                >
                  {complete ? (
                    <CheckCircle2 className={cn("w-3.5 h-3.5", isActive ? "text-emerald-300" : "text-emerald-500")} />
                  ) : (
                    <AlertCircle className={cn("w-3.5 h-3.5", isActive ? "text-amber-300" : "text-amber-500")} />
                  )}
                  {it.tipo === "tour" ? texts.tour : texts.transfer} {i + 1}
                  {it.isReturn && <ArrowLeftRight className="w-3 h-3 opacity-70" />}
                </button>
              );
            })}
            {/* Add new service button */}
            {onAddService && (
              <button
                onClick={onAddService}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap border-2 border-dashed border-[#4A0E0E]/30 text-[#4A0E0E]/60 hover:border-[#4A0E0E] hover:text-[#4A0E0E] transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                {texts.addService}
              </button>
            )}
          </div>

          {/* Same info toggle (Clean, modern responsive mobile-first card) */}
          <div className={cn(
            "p-4 rounded-2xl border transition-all space-y-3",
            useSameInfo
              ? "bg-[#4A0E0E]/5 border-[#4A0E0E]/30 shadow-sm"
              : "bg-white border-[#4A0E0E]/15 shadow-sm"
          )}>
            <div className="flex items-start gap-3">
              <Switch
                id="same-info"
                checked={useSameInfo}
                onCheckedChange={(checked) => {
                  setUseSameInfo(checked);
                  if (checked && updateAllItems) {
                    updateAllItems({
                      passengers: item.passengers,
                      ninos: item.ninos,
                      ninosMenores9: item.ninosMenores9,
                      specialRequests: item.specialRequests,
                    });
                  }
                }}
                className="mt-0.5 shrink-0 data-[state=checked]:bg-[#4A0E0E]"
              />
              <div className="space-y-1 min-w-0 flex-1">
                <Label htmlFor="same-info" className="text-sm font-bold text-[#4A0E0E] cursor-pointer block leading-snug">
                  {texts.useSameInfo}
                </Label>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {texts.useSameInfoDesc}
                </p>
              </div>
            </div>

            {/* Manual apply to all button when toggle is off */}
            {!useSameInfo && items.length > 1 && (
              <div className="pt-2 border-t border-[#4A0E0E]/10 flex justify-end">
                <button
                  type="button"
                  onClick={handleApplyToAll}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-[#4A0E0E] bg-[#4A0E0E]/10 hover:bg-[#4A0E0E]/15 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {texts.applyToAll}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── Form card ─── */}
      {(() => {
        const isEventItem = Boolean(item.isEvent || item.tipo === "evento" || item.eventId);
        const hasFixedEventDate = isEventItem && (item.hasFixedDate === true || Boolean(item.eventFixedDate || item.eventDoc?.date));
        const hasFixedEventTime = isEventItem && (item.hasFixedTime === true || Boolean(item.eventFixedTime || item.eventDoc?.time));
        const maxPaxAllowed = isEventItem && typeof item.availableSpots === 'number' && item.availableSpots > 0 
          ? Math.min(8, item.availableSpots) 
          : 8;
        const isSoldOut = isEventItem && (item.isSoldOut || (typeof item.availableSpots === 'number' && item.availableSpots <= 0));

        return (
          <div
            key={item.id || idx}
            className="animate-in fade-in-0 duration-200"
          >
            <Card className="border-[#4A0E0E]/10 shadow-md">
              {/* Card header */}
              <div className="bg-[#4A0E0E]/5 px-4 py-3 border-b border-[#4A0E0E]/10 flex justify-between items-center flex-wrap gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-[#4A0E0E] uppercase tracking-wider">
                    {isEventItem ? texts.event : item.tipo === "tour" ? texts.tour : texts.transfer}
                    {items.length > 1 ? ` (${idx + 1}/${items.length})` : ""}
                  </span>
                  {isEventItem && (
                    <Badge className="bg-accent text-white border-0 text-[10px] font-semibold">
                      {texts.event}
                    </Badge>
                  )}
                  {isEventItem && typeof item.availableSpots === 'number' && (
                    <Badge className={cn(
                      "border-0 text-[10px] font-semibold",
                      item.availableSpots <= 3 ? "bg-amber-600 text-white" : "bg-emerald-700 text-white"
                    )}>
                      {texts.eventAvailableSpots} {item.availableSpots}
                    </Badge>
                  )}
                  {item.isReturn && (
                    <Badge className="bg-[#4A0E0E]/10 text-[#4A0E0E] border-0 text-[10px] font-semibold">
                      <ArrowLeftRight className="w-2.5 h-2.5 mr-1" />
                      {texts.returnBadge}
                    </Badge>
                  )}
                  {useSameInfo && items.length > 1 && (
                    <Badge className="bg-blue-100 text-blue-700 border-0 text-[10px] font-semibold">
                      {texts.sameForEveryoneBadge}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#4A0E0E]/60 font-mono">{item.date} {item.time}</span>
                  {onRemoveItem && (
                    <button
                      type="button"
                      onClick={() => setItemToDelete(item)}
                      className="flex items-center gap-1 text-xs font-bold text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100/80 border border-red-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer touch-manipulation ml-2"
                      title={isEventItem ? texts.removeEvent : item.tipo === "tour" ? texts.removeTour : texts.removeService}
                      aria-label={`${texts.removeService}: ${item.tourTitle || item.serviceSubLabel || texts.service}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">
                        {isEventItem ? texts.removeEvent : item.tipo === "tour" ? texts.removeTour : texts.removeService}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              <CardContent className="p-6 space-y-6">

                {/* Addresses */}
                <div className="grid md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <div className="flex justify-between items-baseline gap-2">
                      <Label className="flex items-center gap-1.5 font-bold text-xs text-[#4A0E0E] uppercase">
                        <MapPin className="w-3.5 h-3.5 text-[#4A0E0E]" />
                        {texts.pickup} *
                      </Label>
                      {(item.originLabel || item.origen) && (
                        <span className="text-[10px] text-muted-foreground font-semibold truncate max-w-[170px]" title={item.originLabel || item.origen}>
                          {texts.quotedRoute} {item.originLabel || item.origen}
                        </span>
                      )}
                    </div>
                    <Input
                      placeholder={texts.pickupPlaceholder || texts.pickup}
                      value={item.pickupAddress !== undefined && item.pickupAddress !== "" ? item.pickupAddress : (item.originLabel || item.origen || item.originKey || (item.transferDoc?.from) || "")}
                      onChange={(e) => handleUpdate({ pickupAddress: e.target.value })}
                      className={errors[`item_${idx}_pickup`]
                        ? "border-destructive focus-visible:ring-destructive"
                        : "border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E]"}
                    />
                    <p className="text-[10px] text-muted-foreground">{texts.pickupHint}</p>
                    {errors[`item_${idx}_pickup`] && (
                      <p className="text-xs text-destructive">{errors[`item_${idx}_pickup`]}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-baseline gap-2">
                      <Label className="flex items-center gap-1.5 font-bold text-xs text-[#4A0E0E] uppercase">
                        <MapPin className="w-3.5 h-3.5 text-[#4A0E0E]" />
                        {texts.dropoff} *
                      </Label>
                      {(item.destinationLabel || item.destino) && (
                        <span className="text-[10px] text-muted-foreground font-semibold truncate max-w-[170px]" title={item.destinationLabel || item.destino}>
                          {texts.quotedRoute} {item.destinationLabel || item.destino}
                        </span>
                      )}
                    </div>
                    <Input
                      placeholder={texts.dropoffPlaceholder || texts.dropoff}
                      value={item.dropoffAddress !== undefined && item.dropoffAddress !== "" ? item.dropoffAddress : (item.destinationLabel || item.destino || item.destinationKey || (item.transferDoc?.to) || "")}
                      onChange={(e) => handleUpdate({ dropoffAddress: e.target.value })}
                      className={errors[`item_${idx}_dropoff`]
                        ? "border-destructive focus-visible:ring-destructive"
                        : "border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E]"}
                    />
                    <p className="text-[10px] text-muted-foreground">{texts.dropoffHint}</p>
                    {errors[`item_${idx}_dropoff`] && (
                      <p className="text-xs text-destructive">{errors[`item_${idx}_dropoff`]}</p>
                    )}
                  </div>
                </div>

                {/* Flight + Passengers */}
                <div className="grid md:grid-cols-2 gap-5">
                  {/* Flight Number */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-baseline">
                      <Label className="flex items-center gap-1.5 font-bold text-xs text-[#4A0E0E] uppercase">
                        <Plane className="w-3.5 h-3.5 text-[#4A0E0E]" />
                        {texts.flight}
                      </Label>
                      <span className="text-[10px] text-muted-foreground">{texts.flightHint}</span>
                    </div>
                    <Input
                      placeholder="AF1234 / N/A"
                      value={item.flightNumber || ""}
                      onChange={(e) => handleUpdate({ flightNumber: e.target.value })}
                      className={errors[`item_${idx}_flight`]
                        ? "border-destructive focus-visible:ring-destructive"
                        : "border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E]"}
                    />
                    {errors[`item_${idx}_flight`] && (
                      <p className="text-xs text-destructive">{errors[`item_${idx}_flight`]}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Passengers */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-baseline">
                        <Label className="text-xs font-bold text-[#4A0E0E] uppercase">{texts.passengers} *</Label>
                        {isEventItem && typeof item.availableSpots === 'number' && (
                          <span className="text-[10px] text-amber-800 font-bold">
                            Máx: {maxPaxAllowed}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="Disminuir pasajeros"
                          onClick={() => {
                            const current = Number(item.passengers || item.pasajeros || 1);
                            const next = Math.max(1, current - 1);
                            let autoVeh = item.vehiculo || "coche";
                            if (next > 6) autoVeh = "van";
                            else if (next > 4 && autoVeh === "coche") autoVeh = "minivan";
                            
                            const updatePayload: any = {
                              passengers: next,
                              pasajeros: next,
                              vehiculo: autoVeh,
                              vehicle: autoVeh,
                              vehicleType: autoVeh,
                            };

                            if (isEventItem && (item.pricePerPerson || item.precio)) {
                              const ppp = Number(item.pricePerPerson || item.precio || 0);
                              updatePayload.totalPrice = ppp * next;
                            }

                            handleUpdate(updatePayload);
                          }}
                          disabled={Number(item.passengers || item.pasajeros || 1) <= 1}
                          className="size-10 rounded-lg border border-[#4A0E0E]/20 bg-white font-bold text-lg text-[#4A0E0E] flex items-center justify-center hover:bg-[#4A0E0E]/5 disabled:opacity-40 select-none cursor-pointer transition-colors shadow-sm shrink-0"
                        >
                          -
                        </button>

                        <Input
                          type="number"
                          min="1"
                          max={maxPaxAllowed}
                          value={item.passengers === undefined || item.passengers === "" ? "" : item.passengers}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (v === "") {
                              handleUpdate({ passengers: "", pasajeros: "" });
                              return;
                            }
                            const num = Math.min(maxPaxAllowed, Math.max(1, parseInt(v, 10) || 1));
                            let autoVeh = item.vehiculo || item.vehicle || item.vehicleType || "coche";
                            if (num > 6) autoVeh = "van";
                            else if (num > 4 && autoVeh === "coche") autoVeh = "minivan";
                            
                            const updatePayload: any = {
                              passengers: num,
                              pasajeros: num,
                              vehiculo: autoVeh,
                              vehicle: autoVeh,
                              vehicleType: autoVeh,
                            };

                            if (isEventItem && (item.pricePerPerson || item.precio)) {
                              const ppp = Number(item.pricePerPerson || item.precio || 0);
                              updatePayload.totalPrice = ppp * num;
                            }

                            handleUpdate(updatePayload);
                          }}
                          onBlur={(e) => {
                            if (e.target.value === "" || Number(e.target.value) < 1) {
                              const updatePayload: any = { passengers: 1, pasajeros: 1 };
                              if (isEventItem && (item.pricePerPerson || item.precio)) {
                                updatePayload.totalPrice = Number(item.pricePerPerson || item.precio || 0);
                              }
                              handleUpdate(updatePayload);
                            }
                          }}
                          className={cn(
                            "h-10 text-center font-bold text-sm",
                            errors[`item_${idx}_passengers`]
                              ? "border-destructive focus-visible:ring-destructive"
                              : "border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E]"
                          )}
                        />

                        <button
                          type="button"
                          aria-label="Aumentar pasajeros"
                          onClick={() => {
                            const current = Number(item.passengers || item.pasajeros || 1);
                            const next = Math.min(maxPaxAllowed, current + 1);
                            let autoVeh = item.vehiculo || "coche";
                            if (next > 6) autoVeh = "van";
                            else if (next > 4 && autoVeh === "coche") autoVeh = "minivan";
                            
                            const updatePayload: any = {
                              passengers: next,
                              pasajeros: next,
                              vehiculo: autoVeh,
                              vehicle: autoVeh,
                              vehicleType: autoVeh,
                            };

                            if (isEventItem && (item.pricePerPerson || item.precio)) {
                              const ppp = Number(item.pricePerPerson || item.precio || 0);
                              updatePayload.totalPrice = ppp * next;
                            }

                            handleUpdate(updatePayload);
                          }}
                          disabled={Number(item.passengers || item.pasajeros || 1) >= maxPaxAllowed}
                          className="size-10 rounded-lg border border-[#4A0E0E]/20 bg-white font-bold text-lg text-[#4A0E0E] flex items-center justify-center hover:bg-[#4A0E0E]/5 disabled:opacity-40 select-none cursor-pointer transition-colors shadow-sm shrink-0"
                        >
                          +
                        </button>
                      </div>

                      {/* Mensaje fijo de WhatsApp si no es evento */}
                      {!isEventItem && (
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span>{locale === 'es' ? '¿Más de 8 pasajeros?' : locale === 'fr' ? 'Plus de 8 passagers ?' : 'More than 8 passengers?'}</span>
                          <a
                            href={`https://wa.me/33778706325?text=${encodeURIComponent(locale === 'es' ? 'Hola, me gustaría cotizar un servicio para más de 8 pasajeros.' : locale === 'fr' ? 'Bonjour, je souhaite réserver pour plus de 8 passagers.' : 'Hello, I would like to request a quote for more than 8 passengers.')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-green-600 hover:underline"
                          >
                            {locale === 'es' ? 'Contactar al WhatsApp' : locale === 'fr' ? 'Contacter sur WhatsApp' : 'Contact on WhatsApp'}
                          </a>
                        </div>
                      )}
                      {errors[`item_${idx}_passengers`] && (
                        <p className="text-xs text-destructive font-medium">{errors[`item_${idx}_passengers`]}</p>
                      )}
                    </div>

                    {/* Children */}
                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-[#4A0E0E] uppercase">{texts.children}</Label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="Disminuir niños"
                          onClick={() => {
                            const current = Number(item.ninos || 0);
                            const next = Math.max(0, current - 1);
                            handleUpdate({ ninos: next });
                          }}
                          disabled={Number(item.ninos || 0) <= 0}
                          className="size-10 rounded-lg border border-[#4A0E0E]/20 bg-white font-bold text-lg text-[#4A0E0E] flex items-center justify-center hover:bg-[#4A0E0E]/5 disabled:opacity-40 select-none cursor-pointer transition-colors shadow-sm shrink-0"
                        >
                          -
                        </button>
                        <Input
                          type="number"
                          min="0"
                          max="8"
                          value={item.ninos === undefined || item.ninos === 0 ? (item.ninos === "" ? "" : 0) : item.ninos}
                          onChange={(e) => {
                            const v = e.target.value;
                            handleUpdate({ ninos: v === "" ? "" : Math.max(0, parseInt(v) || 0) });
                          }}
                          onBlur={(e) => {
                            if (e.target.value === "") {
                              handleUpdate({ ninos: 0 });
                            }
                          }}
                          className="h-10 text-center font-bold text-sm border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E]"
                        />
                        <button
                          type="button"
                          aria-label="Aumentar niños"
                          onClick={() => {
                            const current = Number(item.ninos || 0);
                            const next = Math.min(8, current + 1);
                            handleUpdate({ ninos: next });
                          }}
                          disabled={Number(item.ninos || 0) >= 8}
                          className="size-10 rounded-lg border border-[#4A0E0E]/20 bg-white font-bold text-lg text-[#4A0E0E] flex items-center justify-center hover:bg-[#4A0E0E]/5 disabled:opacity-40 select-none cursor-pointer transition-colors shadow-sm shrink-0"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Children ages */}
                {Number(item.ninos) > 0 && (
                  <div className="space-y-2 bg-[#4A0E0E]/5 p-3 rounded-lg border border-[#4A0E0E]/10">
                    <Label className="text-xs font-bold text-[#4A0E0E] uppercase">
                      {texts.childrenAges} *
                    </Label>
                    <Input
                      type="text"
                      placeholder={texts.childrenAgesPlaceholder}
                      value={item.ninosMenores9 || ""}
                      onChange={(e) => handleUpdate({ ninosMenores9: e.target.value })}
                      className={errors[`item_${idx}_ninosMenores9`]
                        ? "border-destructive focus-visible:ring-destructive"
                        : "border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E]"}
                    />
                    {errors[`item_${idx}_ninosMenores9`] && (
                      <p className="text-xs text-destructive">{errors[`item_${idx}_ninosMenores9`]}</p>
                    )}
                  </div>
                )}

                {/* Date + Time */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-baseline">
                      <Label className="text-xs font-bold text-[#4A0E0E] uppercase">{texts.date} *</Label>
                      {hasFixedEventDate ? (
                        <span className="text-[10px] text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          🔒 {texts.eventFixedDate}
                        </span>
                      ) : isReturnItem && minDate > todayStr ? (
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {locale === 'es' ? `(Mín. ida: ${minDate})` : locale === 'fr' ? `(Min. aller : ${minDate})` : `(Min. outbound: ${minDate})`}
                        </span>
                      ) : null}
                    </div>
                    <Input
                      type="date"
                      min={minDate}
                      value={item.date || ""}
                      disabled={hasFixedEventDate}
                      onChange={(e) => {
                        if (hasFixedEventDate) return;
                        const val = e.target.value;
                        if (val && val < minDate) {
                          handleUpdate({ date: minDate, fecha: minDate });
                        } else {
                          handleUpdate({ date: val, fecha: val });
                        }
                      }}
                      className={cn(
                        errors[`item_${idx}_date`]
                          ? "border-destructive focus-visible:ring-destructive"
                          : "border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E]",
                        hasFixedEventDate && "bg-gray-100/90 text-[#4A0E0E] cursor-not-allowed font-medium opacity-90"
                      )}
                    />
                    {errors[`item_${idx}_date`] && (
                      <p className="text-xs text-destructive">{errors[`item_${idx}_date`]}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label className="text-xs font-bold text-[#4A0E0E] uppercase">{texts.time} *</Label>
                      {hasFixedEventTime ? (
                        <span className="text-[10px] text-amber-800 font-semibold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                          🔒 {texts.eventFixedTime}
                        </span>
                      ) : item.time && isNightTime(item.time) ? (
                        <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                          🌙 +5€ Nocturno
                        </span>
                      ) : null}
                    </div>
                    <Input
                      type="time"
                      value={item.time || ""}
                      disabled={hasFixedEventTime}
                      onChange={(e) => {
                        if (hasFixedEventTime) return;
                        handleUpdate({ time: e.target.value, hora: e.target.value });
                      }}
                      className={cn(
                        errors[`item_${idx}_time`]
                          ? "border-destructive focus-visible:ring-destructive"
                          : "border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E]",
                        hasFixedEventTime && "bg-gray-100/90 text-[#4A0E0E] cursor-not-allowed font-medium opacity-90"
                      )}
                    />
                    {errors[`item_${idx}_time`] && (
                      <p className="text-xs text-destructive">{errors[`item_${idx}_time`]}</p>
                    )}
                  </div>
                </div>

                {/* Luggage */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-baseline">
                      <Label className="flex items-center gap-1.5 text-xs font-bold text-[#4A0E0E] uppercase">
                        <Luggage className="w-3.5 h-3.5" />
                        {texts.luggage23}
                      </Label>
                      {isReturnItem && minLuggage23 > 0 && (
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {locale === 'es' ? `(Mín. ${minLuggage23} de ida)` : locale === 'fr' ? `(Min. ${minLuggage23} aller)` : `(Min. ${minLuggage23} outbound)`}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Disminuir maletas 23kg"
                        onClick={() => {
                          const current = Number(item.luggage23kg || 0);
                          const next = Math.max(minLuggage23, current - 1);
                          handleUpdate({ luggage23kg: next });
                        }}
                        disabled={Number(item.luggage23kg || 0) <= minLuggage23}
                        className="size-10 rounded-lg border border-[#4A0E0E]/20 bg-white font-bold text-lg text-[#4A0E0E] flex items-center justify-center hover:bg-[#4A0E0E]/5 disabled:opacity-40 select-none cursor-pointer transition-colors shadow-sm shrink-0"
                      >
                        -
                      </button>
                      <Input
                        type="number"
                        min={minLuggage23}
                        max="20"
                        value={item.luggage23kg === undefined || item.luggage23kg === 0 ? (item.luggage23kg === "" ? "" : 0) : item.luggage23kg}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v === "") {
                            handleUpdate({ luggage23kg: "" });
                          } else {
                            const num = Math.max(minLuggage23, parseInt(v) || 0);
                            handleUpdate({ luggage23kg: num });
                          }
                        }}
                        onBlur={(e) => {
                          if (e.target.value === "" || Number(e.target.value) < minLuggage23) {
                            handleUpdate({ luggage23kg: minLuggage23 });
                          }
                        }}
                        className="h-10 text-center font-bold text-sm border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E]"
                      />
                      <button
                        type="button"
                        aria-label="Aumentar maletas 23kg"
                        onClick={() => {
                          const current = Number(item.luggage23kg || minLuggage23);
                          const next = current + 1;
                          handleUpdate({ luggage23kg: next });
                        }}
                        className="size-10 rounded-lg border border-[#4A0E0E]/20 bg-white font-bold text-lg text-[#4A0E0E] flex items-center justify-center hover:bg-[#4A0E0E]/5 select-none cursor-pointer transition-colors shadow-sm shrink-0"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-baseline">
                      <Label className="flex items-center gap-1.5 text-xs font-bold text-[#4A0E0E] uppercase">
                        <Luggage className="w-3.5 h-3.5" />
                        {texts.luggage10}
                      </Label>
                      {isReturnItem && minLuggage10 > 0 && (
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {locale === 'es' ? `(Mín. ${minLuggage10} de ida)` : locale === 'fr' ? `(Min. ${minLuggage10} aller)` : `(Min. ${minLuggage10} outbound)`}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Disminuir maletas 10kg"
                        onClick={() => {
                          const current = Number(item.luggage10kg || 0);
                          const next = Math.max(minLuggage10, current - 1);
                          handleUpdate({ luggage10kg: next });
                        }}
                        disabled={Number(item.luggage10kg || 0) <= minLuggage10}
                        className="size-10 rounded-lg border border-[#4A0E0E]/20 bg-white font-bold text-lg text-[#4A0E0E] flex items-center justify-center hover:bg-[#4A0E0E]/5 disabled:opacity-40 select-none cursor-pointer transition-colors shadow-sm shrink-0"
                      >
                        -
                      </button>
                      <Input
                        type="number"
                        min={minLuggage10}
                        max="20"
                        value={item.luggage10kg === undefined || item.luggage10kg === 0 ? (item.luggage10kg === "" ? "" : 0) : item.luggage10kg}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v === "") {
                            handleUpdate({ luggage10kg: "" });
                          } else {
                            const num = Math.max(minLuggage10, parseInt(v) || 0);
                            handleUpdate({ luggage10kg: num });
                          }
                        }}
                        onBlur={(e) => {
                          if (e.target.value === "" || Number(e.target.value) < minLuggage10) {
                            handleUpdate({ luggage10kg: minLuggage10 });
                          }
                        }}
                        className="h-10 text-center font-bold text-sm border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E]"
                      />
                      <button
                        type="button"
                        aria-label="Aumentar maletas 10kg"
                        onClick={() => {
                          const current = Number(item.luggage10kg || minLuggage10);
                          const next = current + 1;
                          handleUpdate({ luggage10kg: next });
                        }}
                        className="size-10 rounded-lg border border-[#4A0E0E]/20 bg-white font-bold text-lg text-[#4A0E0E] flex items-center justify-center hover:bg-[#4A0E0E]/5 select-none cursor-pointer transition-colors shadow-sm shrink-0"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

              {/* Special requests */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2 font-semibold">
                  <MessageSquare className="w-4 h-4 text-[#4A0E0E]" />
                  {texts.requests}
                </Label>
                <Textarea
                  placeholder={texts.requestsPlaceholder}
                  value={item.specialRequests || ""}
                  onChange={(e) => handleUpdate({ specialRequests: e.target.value })}
                  className="border-[#4A0E0E]/20 focus-visible:ring-[#4A0E0E] min-h-[80px]"
                />
              </div>

              {/* Quick actions row */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#4A0E0E]/10">
                {/* Book return */}
                {canAddReturn && onAddReturn && (
                  <button
                    onClick={() => onAddReturn(item)}
                    className="flex items-center gap-1.5 text-xs font-bold text-[#4A0E0E]/70 hover:text-[#4A0E0E] border border-[#4A0E0E]/20 hover:border-[#4A0E0E] px-3 py-1.5 rounded-lg transition-all"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    {texts.addReturn}
                  </button>
                )}
                {/* Add new service */}
                {onAddService && (
                  <button
                    onClick={onAddService}
                    className="flex items-center gap-1.5 text-xs font-bold text-[#4A0E0E]/70 hover:text-[#4A0E0E] border border-[#4A0E0E]/20 hover:border-[#4A0E0E] px-3 py-1.5 rounded-lg transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {texts.addService}
                  </button>
                )}
                {/* Remove (accessible on both mobile and PC) */}
                {onRemoveItem && (
                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    className="flex items-center gap-1.5 text-xs font-bold text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100/80 border border-red-200 hover:border-red-400 px-3 py-1.5 rounded-lg transition-all ml-auto cursor-pointer touch-manipulation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {isEventItem ? texts.removeEvent : item.tipo === "tour" ? texts.removeTour : texts.removeService}
                  </button>
                )}
              </div>

            </CardContent>
          </Card>
        </div>
        );
      })()}

      {/* Navigation buttons */}
      <div className="flex gap-4">
        <Button
          variant="outline"
          onClick={() => {
            if (activeItemIndex > 0 && setActiveItemIndex) {
              setActiveItemIndex(activeItemIndex - 1);
            } else {
              onBack();
            }
          }}
          className="h-12 border-[#4A0E0E] text-[#4A0E0E] hover:bg-[#4A0E0E]/5 text-lg font-bold flex-1"
        >
          <ArrowLeft className="mr-2 w-5 h-5" />
          {texts.back}
        </Button>
        <Button
          onClick={handleNextClick}
          className="h-12 bg-[#4A0E0E] hover:bg-[#3A0B0B] text-white text-lg font-bold flex-[2] group"
        >
          {isLastItem ? texts.next : texts.nextItem}
          <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </Button>
      </div>

      {/* Confirmation Dialog for deletion */}
      <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <AlertDialogContent className="bg-white rounded-2xl border border-[#4A0E0E]/15 p-6 max-w-md mx-4">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-[#4A0E0E]">
              {texts.deleteConfirmTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground pt-1">
              {texts.deleteConfirmDesc}
              {itemToDelete && (
                <span className="block mt-2 p-2.5 rounded-lg bg-[#4A0E0E]/5 text-[#4A0E0E] font-semibold text-xs border border-[#4A0E0E]/10 truncate">
                  {itemToDelete.isEvent || itemToDelete.tipo === "evento"
                    ? (itemToDelete.eventTitle || itemToDelete.title || itemToDelete.serviceSubLabel || texts.event)
                    : itemToDelete.tipo === "tour"
                    ? (itemToDelete.tourTitle || itemToDelete.tourDoc?.title || texts.tour)
                    : [itemToDelete.originLabel || itemToDelete.origen, itemToDelete.destinationLabel || itemToDelete.destino]
                        .filter((v: any) => v && String(v).toLowerCase() !== "undefined" && String(v).trim() !== "")
                        .join(" → ") || texts.transfer}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row justify-end gap-2 sm:gap-2 pt-3">
            <AlertDialogCancel className="mt-0 rounded-xl border-[#4A0E0E]/20 text-[#4A0E0E] hover:bg-[#4A0E0E]/5 font-semibold text-xs h-10 px-4">
              {texts.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (itemToDelete && onRemoveItem) {
                  onRemoveItem(itemToDelete.id);
                  setItemToDelete(null);
                }
              }}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs h-10 px-4 transition-colors"
            >
              {texts.confirmDelete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
