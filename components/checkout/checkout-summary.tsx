"use client";

import { useTranslation } from "@/contexts/i18n-context";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  MapPin, Users, Calendar, Clock, Car, Plane, Luggage,
  Plus, ArrowLeftRight, Trash2, CheckCircle2, AlertCircle, Sparkles,
} from "lucide-react";
import { useMemo, useEffect, useState } from "react";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "@/components/ui/carousel";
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
import { cn } from "@/lib/utils";

interface CheckoutSummaryProps {
  items: any[];
  total: number;
  deposit: number;
  activeItemIndex?: number;
  setActiveItemIndex?: (index: number) => void;
  onAddQuote?: () => void;
  onRemoveItem?: (id: number | string) => void;
  onAddReturn?: (sourceItem: any) => void;
}

const fmtMoney = (n: number | string | undefined | null) => {
  const num = Number(n || 0);
  try {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(isFinite(num) ? num : 0);
  } catch {
    return `${Math.round((isFinite(num) ? num : 0) * 100) / 100}€`;
  }
};

/** Returns true if the item has enough data to be considered "complete" */
function isItemComplete(item: any): boolean {
  if (!item) return false;
  const isEvent = Boolean(item.isEvent || item.tipo === "evento");
  if (!isEvent) {
    if (!item.pickupAddress?.trim()) return false;
    if (!item.dropoffAddress?.trim()) return false;
  }
  if (!item.date || !item.time) return false;
  return true;
}

export function CheckoutSummary({
  items,
  total,
  deposit,
  activeItemIndex = 0,
  setActiveItemIndex,
  onAddQuote,
  onRemoveItem,
  onAddReturn,
}: CheckoutSummaryProps) {
  const { locale } = useTranslation();
  const [api, setApi] = useState<CarouselApi>();
  const [itemToDelete, setItemToDelete] = useState<any | null>(null);

  // Sync Carousel -> activeItemIndex
  useEffect(() => {
    if (!api || !setActiveItemIndex) return;
    const onSelect = () => setActiveItemIndex(api.selectedScrollSnap());
    api.on("select", onSelect);
    return () => { api.off("select", onSelect); };
  }, [api, setActiveItemIndex]);

  // Sync activeItemIndex -> Carousel
  useEffect(() => {
    if (!api || activeItemIndex === undefined) return;
    if (api.selectedScrollSnap() !== activeItemIndex) {
      api.scrollTo(activeItemIndex);
    }
  }, [api, activeItemIndex]);

  const texts = {
    es: {
      summary: "Resumen de Reserva",
      total: "Total del servicio",
      deposit: "Pago hoy (Depósito)",
      remaining: "Saldo el día del servicio",
      passengers: "Pasajeros",
      children: "Niños",
      vehicle: "Vehículo",
      flight: "Vuelo",
      addService: "Añadir Servicio",
      addReturn: "Reservar Regreso",
      removeService: "Eliminar Servicio",
      removeTour: "Eliminar Tour",
      removeEvent: "Eliminar Evento",
      deleteConfirmTitle: "¿Eliminar servicio de la reserva?",
      deleteConfirmDesc: "¿Estás seguro de que deseas eliminar este servicio de tu reserva? El total se actualizará automáticamente.",
      cancel: "Cancelar",
      confirmDelete: "Sí, eliminar",
      complete: "Completo",
      missingInfo: "Falta Info",
      service: "Servicio",
      transfer: "Traslado",
      tour: "Tour",
      event: "Evento",
      basePrice: "Precio base",
      nightSurcharge: "Recargo nocturno (21:00 - 06:00)",
      bulkyLuggage: "Equipaje voluminoso",
      breakdown: "Desglose de la Reserva",
    },
    en: {
      summary: "Booking Summary",
      total: "Total service",
      deposit: "Pay today (Deposit)",
      remaining: "Balance on service day",
      passengers: "Passengers",
      children: "Children",
      vehicle: "Vehicle",
      flight: "Flight",
      addService: "Add Service",
      addReturn: "Book Return",
      removeService: "Remove Service",
      removeTour: "Remove Tour",
      removeEvent: "Remove Event",
      deleteConfirmTitle: "Remove service from booking?",
      deleteConfirmDesc: "Are you sure you want to remove this service from your booking? The total will update automatically.",
      cancel: "Cancel",
      confirmDelete: "Yes, remove",
      complete: "Complete",
      missingInfo: "Missing Info",
      service: "Service",
      transfer: "Transfer",
      tour: "Tour",
      event: "Event",
      basePrice: "Base price",
      nightSurcharge: "Night surcharge (21:00 - 06:00)",
      bulkyLuggage: "Bulky luggage",
      breakdown: "Booking Breakdown",
    },
    fr: {
      summary: "Résumé Réservation",
      total: "Total du service",
      deposit: "Acompte (Aujourd'hui)",
      remaining: "Solde le jour du service",
      passengers: "Passagers",
      children: "Enfants",
      vehicle: "Véhicule",
      flight: "Vol",
      addService: "Ajouter un Service",
      addReturn: "Réserver Retour",
      removeService: "Supprimer le Service",
      removeTour: "Supprimer le Tour",
      removeEvent: "Supprimer l'Événement",
      deleteConfirmTitle: "Supprimer le service de la réservation ?",
      deleteConfirmDesc: "Êtes-vous sûr de vouloir supprimer ce service de votre réservation ? Le montant total sera mis à jour automatiquement.",
      cancel: "Annuler",
      confirmDelete: "Oui, supprimer",
      complete: "Complet",
      missingInfo: "Info Manquante",
      service: "Service",
      transfer: "Transfert",
      tour: "Tour",
      event: "Événement",
      basePrice: "Prix de base",
      nightSurcharge: "Supplément nuit (21:00 - 06:00)",
      bulkyLuggage: "Bagages volumineux",
      breakdown: "Détail de la Réservation",
    },
  }[locale] || {
    summary: "Resumen de Reserva",
    total: "Total del servicio",
    deposit: "Pago hoy (Depósito)",
    remaining: "Saldo el día del servicio",
    passengers: "Pasajeros",
    children: "Niños",
    vehicle: "Vehículo",
    flight: "Vuelo",
    addService: "Añadir Servicio",
    addReturn: "Reservar Regreso",
    removeService: "Eliminar Servicio",
    removeTour: "Eliminar Tour",
    removeEvent: "Eliminar Evento",
    deleteConfirmTitle: "¿Eliminar servicio de la reserva?",
    deleteConfirmDesc: "¿Estás seguro de que deseas eliminar este servicio de tu reserva? El total se actualizará automáticamente.",
    cancel: "Cancelar",
    confirmDelete: "Sí, eliminar",
    complete: "Completo",
    missingInfo: "Falta Info",
    service: "Servicio",
    transfer: "Traslado",
    tour: "Tour",
    event: "Evento",
    basePrice: "Precio base",
    nightSurcharge: "Recargo nocturno (21:00 - 06:00)",
    bulkyLuggage: "Equipaje voluminoso",
    breakdown: "Desglose de la Reserva",
  };

  const activeItem = items[activeItemIndex] ?? items[0];
  const canAddReturn = activeItem?.tipo === "traslado" && !activeItem?.isReturn;

  const getItemLabel = (item: any) => {
    if (item.isEvent || item.tipo === "evento") return texts.event;
    if (item.tipo === "tour") return texts.tour;
    return texts.transfer;
  };

  const getItemTitle = (item: any) => {
    if (item.isEvent || item.tipo === "evento") {
      return item.eventTitle || item.title || item.serviceSubLabel || texts.event;
    }
    if (item.tipo === "tour") {
      return item.tourTitle || item.tourDoc?.title || item.serviceSubLabel || texts.tour;
    }
    return [item.originLabel || item.origen || item.pickupAddress, item.destinationLabel || item.destino || item.dropoffAddress]
      .filter(v => v && String(v).toLowerCase() !== "undefined" && String(v).trim() !== "")
      .join(" → ") || item.serviceSubLabel || texts.transfer;
  };

  return (
    <div className="relative bg-white text-[#4A0E0E] rounded-2xl shadow-2xl overflow-hidden font-sans border border-[#4A0E0E]/10 flex flex-col">

      {/* Header: Boarding pass style */}
      <div className="bg-[#4A0E0E] text-[#D4C483] p-5 flex justify-between items-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#D4C483 1px, transparent 1px)', backgroundSize: '10px 10px' }} />
        <div className="flex items-center gap-3 relative z-10">
          <Plane className="w-6 h-6" />
          <span className="text-xl font-bold uppercase tracking-widest font-serif">REDESERVI</span>
        </div>
        <div className="text-[10px] tracking-[0.2em] opacity-80 uppercase font-medium relative z-10 text-right">
          <div>Boarding Pass</div>
          <div>{texts.summary}</div>
        </div>
      </div>

      {/* Item tabs — pill navigation */}
      {items.length > 1 && (
        <div className="flex gap-2 px-4 pt-3 pb-0 overflow-x-auto scrollbar-hide">
          {items.map((item, idx) => {
            const complete = isItemComplete(item);
            const isActive = idx === activeItemIndex;
            return (
              <button
                key={item.id || idx}
                onClick={() => setActiveItemIndex?.(idx)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border",
                  isActive
                    ? "bg-[#4A0E0E] text-white border-[#4A0E0E]"
                    : "bg-white text-[#4A0E0E]/70 border-[#4A0E0E]/20 hover:border-[#4A0E0E]/50"
                )}
              >
                {complete ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-3 h-3 text-amber-400" />
                )}
                {getItemLabel(item)} {idx + 1}
              </button>
            );
          })}
        </div>
      )}

      {/* Carousel content */}
      <div className="flex-grow overflow-y-auto custom-scrollbar">
        <Carousel setApi={setApi} className="w-full">
          <CarouselContent>
            {items.map((item, idx) => {
              const isEvent = Boolean(item.isEvent || item.tipo === "evento");
              const isTour = item.tipo === "tour" || Boolean(item.tourDoc || item.tourId || item.isTourQuick);
              const itemTitle = getItemTitle(item);
              const label = getItemLabel(item);

              return (
                <CarouselItem key={item.id || idx}>
                  <div className="p-6 space-y-5">
                    {/* Item header */}
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold mb-1">
                          {label} {items.length > 1 ? `${idx + 1}` : ""}
                          {item.isReturn && (
                            <span className="ml-1 inline-flex items-center gap-0.5 text-[#4A0E0E] font-bold">
                              <ArrowLeftRight className="w-3 h-3" /> {locale === 'es' ? 'Regreso' : locale === 'fr' ? 'Retour' : 'Return'}
                            </span>
                          )}
                        </p>
                        <h3 className="font-bold text-[#4A0E0E] text-base leading-tight uppercase font-serif line-clamp-3 break-words whitespace-normal">
                          {itemTitle}
                        </h3>
                        {(item.date || item.time || item.fecha || item.hora) && (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1.5 font-mono">
                            <Calendar className="w-3.5 h-3.5" />
                            {item.date || item.fecha} {item.time || item.hora}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <div className="bg-[#4A0E0E]/5 text-[#4A0E0E] font-bold px-3 py-1 rounded-md text-sm border border-[#4A0E0E]/20">
                          {fmtMoney(item.totalPrice)}
                        </div>
                        {/* Complete badge */}
                        {isItemComplete(item) ? (
                          <Badge className="bg-emerald-100 text-emerald-700 border-0 text-[10px] font-bold">
                            ✓ {texts.complete}
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700 border-0 text-[10px] font-bold">
                            ! {texts.missingInfo}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Info grid */}
                    <div className="grid grid-cols-2 gap-2 bg-[#4A0E0E]/5 p-3 rounded-lg text-sm border border-[#4A0E0E]/10">
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-[#4A0E0E]" />
                        <span className="font-medium text-xs">
                          {item.passengers || item.pasajeros || 1} {texts.passengers}
                        </span>
                      </div>
                      {Number(item.ninos || 0) > 0 && (
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-[#4A0E0E]" />
                          <span className="font-medium text-xs">
                            {item.ninos} {texts.children}
                          </span>
                        </div>
                      )}
                      {item.vehicle && (
                        <div className="flex items-center gap-2">
                          <Car className="w-3.5 h-3.5 text-[#4A0E0E]" />
                          <span className="font-medium text-xs">{item.vehicle}</span>
                        </div>
                      )}
                      {item.flightNumber && (
                        <div className="flex items-center gap-2">
                          <Plane className="w-3.5 h-3.5 text-[#4A0E0E]" />
                          <span className="font-medium text-xs">{item.flightNumber}</span>
                        </div>
                      )}
                    </div>

                    {/* Price breakdown */}
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between text-muted-foreground border-b border-dashed border-[#4A0E0E]/10 pb-1">
                        <span className="uppercase">{texts.basePrice}</span>
                        <span className="font-mono">
                          {fmtMoney(Number(item.totalPrice || 0) - Number(item.nightCharge || 0) - Number(item.bulkyLuggageSurcharge || 0))}
                        </span>
                      </div>
                      {Number(item.nightCharge) > 0 && (
                        <div className="flex justify-between text-amber-700 font-medium border-b border-dashed border-[#4A0E0E]/10 pb-1 pt-1">
                          <span className="uppercase">{texts.nightSurcharge}</span>
                          <span className="font-mono">+{fmtMoney(item.nightCharge)}</span>
                        </div>
                      )}
                      {Number(item.bulkyLuggageSurcharge) > 0 && (
                        <div className="flex justify-between text-muted-foreground border-b border-dashed border-[#4A0E0E]/10 pb-1 pt-1">
                          <span className="uppercase">{texts.bulkyLuggage}</span>
                          <span className="font-mono">+{fmtMoney(item.bulkyLuggageSurcharge)}</span>
                        </div>
                      )}
                    </div>

                    {/* Touch-friendly remove button (always visible for mobile and PC) */}
                    {onRemoveItem && (
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setItemToDelete(item)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100/80 border border-red-200 transition-all cursor-pointer touch-manipulation"
                          title={isEvent ? texts.removeEvent : isTour ? texts.removeTour : texts.removeService}
                          aria-label={`${texts.removeService}: ${itemTitle}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isEvent ? texts.removeEvent : isTour ? texts.removeTour : texts.removeService}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </CarouselItem>
              );
            })}
          </CarouselContent>
          {items.length > 1 && (
            <div className="flex items-center justify-center gap-4 py-2 bg-[#4A0E0E]/5 mx-6 rounded-lg mb-4">
              <CarouselPrevious className="relative inset-0 size-7 bg-white border-[#4A0E0E]/20 text-[#4A0E0E] translate-y-0 hover:bg-[#4A0E0E]/10 translate-x-0" />
              <span className="text-xs font-bold text-[#4A0E0E] uppercase tracking-widest">
                {activeItemIndex + 1} / {items.length}
              </span>
              <CarouselNext className="relative inset-0 size-7 bg-white border-[#4A0E0E]/20 text-[#4A0E0E] translate-y-0 hover:bg-[#4A0E0E]/10 translate-x-0" />
            </div>
          )}
        </Carousel>
      </div>

      {/* Ticket Separator */}
      <div className="relative flex items-center justify-center h-8 bg-white shrink-0">
        <div className="absolute left-[-12px] w-6 h-6 bg-[#F5F5DC] rounded-full border-r border-[#4A0E0E]/10" />
        <div className="w-full mx-6 border-t-[3px] border-dashed border-[#4A0E0E]/20" />
        <div className="absolute right-[-12px] w-6 h-6 bg-[#F5F5DC] rounded-full border-l border-[#4A0E0E]/10" />
      </div>

      {/* Footer Total */}
      <div className="p-5 bg-[#4A0E0E]/5 space-y-3 shrink-0">
        {/* All services recap list with direct trash button for each item */}
        {items.length > 0 && (
          <div className="space-y-2 pb-2 border-b border-[#4A0E0E]/10">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#4A0E0E]/70">
              <span>{texts.breakdown}:</span>
              <span className="text-[10px] font-semibold text-muted-foreground">
                {items.length} {items.length === 1 ? (locale === 'es' ? 'servicio' : 'service') : (locale === 'es' ? 'servicios' : 'services')}
              </span>
            </div>
            {items.map((it, i) => {
              const itTitle = getItemTitle(it);
              const isTour = (it.tipo || "").toLowerCase() === "tour" || Boolean(it.tourDoc || it.tourId || it.isTourQuick);
              const depPct = isTour ? "20%" : "10%";

              return (
                <div
                  key={it.id || i}
                  className="flex justify-between items-center text-xs text-[#4A0E0E]/90 bg-white/60 hover:bg-white p-2 rounded-lg border border-[#4A0E0E]/10 transition-colors"
                >
                  <div className="flex items-center gap-1.5 truncate pr-2 min-w-0">
                    <span className="font-bold text-[11px] text-[#4A0E0E] shrink-0">{i + 1}.</span>
                    <span className="truncate font-medium">{itTitle}</span>
                    <span className="text-[10px] text-muted-foreground shrink-0 hidden sm:inline">
                      ({texts.deposit}: {depPct})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold font-mono text-xs text-[#4A0E0E]">{fmtMoney(it.totalPrice)}</span>
                    {onRemoveItem && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setItemToDelete(it);
                        }}
                        className="p-1.5 rounded-md text-red-500 hover:text-red-700 hover:bg-red-50 active:scale-95 transition-all cursor-pointer touch-manipulation"
                        title={`${texts.removeService}: ${itTitle}`}
                        aria-label={`${texts.removeService}: ${itTitle}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="space-y-2">
          <div className="flex justify-between items-end text-sm">
            <span className="uppercase text-muted-foreground font-bold tracking-wider">
              {locale === 'es' ? 'Total Reserva' : locale === 'fr' ? 'Total Réservation' : 'Total Booking'}
            </span>
            <span className="text-xl font-bold font-mono text-[#4A0E0E]">{fmtMoney(total)}</span>
          </div>
          <div className="flex justify-between items-end">
            <span className="uppercase text-[#4A0E0E] font-bold tracking-wider text-sm">
              {texts.deposit}
            </span>
            <span className="text-2xl font-bold text-[#4A0E0E] font-mono">{fmtMoney(deposit)}</span>
          </div>
          <div className="flex justify-between items-center text-xs text-muted-foreground pt-2 border-t border-[#4A0E0E]/10">
            <span className="uppercase font-semibold">{texts.remaining}</span>
            <span className="font-mono font-bold text-sm text-foreground">{fmtMoney(total - deposit)}</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-2 pt-1">
          {/* Add service */}
          {onAddQuote && (
            <Button
              onClick={onAddQuote}
              variant="outline"
              size="sm"
              className="w-full border-[#4A0E0E] text-[#4A0E0E] hover:bg-[#4A0E0E] hover:text-white font-bold text-xs transition-all h-10 rounded-xl"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              {texts.addService}
            </Button>
          )}
          {/* Add return (only for transfers) */}
          {canAddReturn && onAddReturn && (
            <Button
              onClick={() => onAddReturn(activeItem)}
              variant="outline"
              size="sm"
              className="w-full border-[#4A0E0E]/40 text-[#4A0E0E]/80 hover:bg-[#4A0E0E]/5 font-bold text-xs transition-all h-10 rounded-xl"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 mr-1.5" />
              {texts.addReturn}
            </Button>
          )}
        </div>

        {/* Fake Barcode */}
        <div className="pt-1 flex justify-center opacity-30 mix-blend-multiply">
          <div className="h-6 w-full max-w-[200px]" style={{
            backgroundImage: 'repeating-linear-gradient(90deg, #4A0E0E, #4A0E0E 2px, transparent 2px, transparent 4px, #4A0E0E 4px, #4A0E0E 5px, transparent 5px, transparent 8px, #4A0E0E 8px, #4A0E0E 12px, transparent 12px, transparent 14px)'
          }} />
        </div>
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
                  {getItemTitle(itemToDelete)}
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

