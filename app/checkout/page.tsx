"use client";

import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CheckoutSummary } from "@/components/checkout/checkout-summary";
import { StepContact } from "@/components/checkout/step-contact";
import { StepServiceDetails } from "@/components/checkout/step-service-details";
import { StepPayment } from "@/components/checkout/step-payment";
import { AddServiceModal } from "@/components/checkout/add-service-modal";
import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/contexts/i18n-context";
import { ChevronRight, Check, ShoppingCart, Plus } from "lucide-react";
import {
  trackInitiateCheckout,
  trackAddToCart,
  trackLead,
  trackAddPaymentInfo,
} from "@/lib/fpixel";

import { calcBaseTransferPrice, isNightTime } from "@/lib/pricing";
import { computePriceForPax } from "@/sanity/lib/price";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Metadata } from "next";

function EmptyCartState({ onAddService }: { onAddService: () => void }) {
  const { locale } = useTranslation();

  const texts = {
    es: {
      emptyBadge: "0 servicios",
      title: "Tu carrito está vacío",
      subtitle: "No tienes ningún tour, traslado ni evento en tu reserva actual. Agrega servicios para continuar o cotizar tu viaje.",
      addService: "Añadir Servicio / Tour",
      exploreTours: "Explorar Tours",
      exploreTransfers: "Cotizar Traslados",
      exploreEvents: "Ver Eventos",
      home: "Volver al Inicio",
      optionsLabel: "O descubre nuestras opciones disponibles:",
    },
    en: {
      emptyBadge: "0 services",
      title: "Your cart is empty",
      subtitle: "You don't have any tours, transfers, or events in your current booking. Add services to continue your reservation.",
      addService: "Add Service / Tour",
      exploreTours: "Explore Tours",
      exploreTransfers: "Book Transfers",
      exploreEvents: "View Events",
      home: "Back to Home",
      optionsLabel: "Or explore available options:",
    },
    fr: {
      emptyBadge: "0 services",
      title: "Votre panier est vide",
      subtitle: "Vous n'avez aucun tour, transfert ou événement dans votre réservation actuelle. Ajoutez des services pour continuer.",
      addService: "Ajouter un Service / Tour",
      exploreTours: "Explorer les Tours",
      exploreTransfers: "Réserver un Transfert",
      exploreEvents: "Voir les Événements",
      home: "Retour à l'Accueil",
      optionsLabel: "Ou découvrez nos options disponibles :",
    },
  }[locale] || {
    emptyBadge: "0 servicios",
    title: "Tu carrito está vacío",
    subtitle: "No tienes ningún tour, traslado ni evento en tu reserva actual. Agrega servicios para continuar o cotizar tu viaje.",
    addService: "Añadir Servicio / Tour",
    exploreTours: "Explorar Tours",
    exploreTransfers: "Cotizar Traslados",
    exploreEvents: "Ver Eventos",
    home: "Volver al Inicio",
    optionsLabel: "O descubre nuestras opciones disponibles:",
  };

  return (
    <section aria-labelledby="empty-cart-title" className="max-w-2xl mx-auto my-8 sm:my-12 text-center px-2">
      <Card className="border-[#4A0E0E]/15 shadow-2xl bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-12 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#D4C483]/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#4A0E0E]/5 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

        <div className="relative z-10 flex flex-col items-center">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-[#4A0E0E]/5 border border-[#4A0E0E]/15 flex items-center justify-center mb-6 shadow-inner animate-in zoom-in-75 duration-300">
            <ShoppingCart className="w-10 h-10 sm:w-12 sm:h-12 text-[#4A0E0E]" />
          </div>

          <Badge className="bg-[#4A0E0E]/10 text-[#4A0E0E] border-0 text-xs font-bold uppercase tracking-widest px-3 py-1 mb-4">
            {texts.emptyBadge}
          </Badge>

          <h2 id="empty-cart-title" className="text-2xl sm:text-3xl font-bold font-serif text-[#4A0E0E] mb-3">
            {texts.title}
          </h2>

          <p className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto mb-8 leading-relaxed">
            {texts.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto justify-center mb-6">
            <Button
              onClick={onAddService}
              className="w-full sm:w-auto bg-[#4A0E0E] hover:bg-[#3A0B0B] text-white font-bold h-12 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
            >
              <Plus className="w-4 h-4" />
              {texts.addService}
            </Button>
            <Link href="/" className="w-full sm:w-auto">
              <Button
                variant="outline"
                className="w-full sm:w-auto border-[#4A0E0E]/30 text-[#4A0E0E] hover:bg-[#4A0E0E]/5 font-bold h-12 px-6 rounded-xl cursor-pointer touch-manipulation"
              >
                {texts.home}
              </Button>
            </Link>
          </div>

          {/* Quick Category Exploration */}
          <div className="pt-6 border-t border-[#4A0E0E]/10 w-full">
            <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold mb-3">
              {texts.optionsLabel}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/#tours">
                <Button variant="ghost" size="sm" className="text-xs font-semibold text-[#4A0E0E] hover:bg-[#4A0E0E]/10 rounded-lg">
                  {texts.exploreTours} →
                </Button>
              </Link>
              <Link href="/#traslados">
                <Button variant="ghost" size="sm" className="text-xs font-semibold text-[#4A0E0E] hover:bg-[#4A0E0E]/10 rounded-lg">
                  {texts.exploreTransfers} →
                </Button>
              </Link>
              <Link href="/eventos">
                <Button variant="ghost" size="sm" className="text-xs font-semibold text-[#4A0E0E] hover:bg-[#4A0E0E]/10 rounded-lg">
                  {texts.exploreEvents} →
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}

function computeFromTransferDoc(pax: number, doc: any, vehiculo?: string) {
  const n = Math.max(1, Math.floor(Number(pax) || 1));
  const p4 = Number(doc?.priceP4 || 0);
  const p5 = Number(doc?.priceP5 || p4);
  const p6 = Number(doc?.priceP6 || p5);
  const p7 = Number(doc?.priceP7 || p6);
  const p8 = Number(doc?.priceP8 || p7);

  // Si son 1 a 4 pasajeros y seleccionan minivan (80€) o van (95€)
  if (n <= 4) {
    if (vehiculo === "minivan") return 80;
    if (vehiculo === "van") return 95;
    return p4;
  }

  // De 5 en adelante se manejan las tarifas normales
  if (n === 5) return p5;
  if (n === 6) return p6;
  if (n === 7) return p7;
  if (n === 8) return p8;

  const extra = Math.max(0, n - 8) * 20;
  return p8 + extra;
}

export default function CheckoutPage() {
  const [step, setStep] = useState(1);
  const [bookingData, setBookingData] = useState<any>(null);
  const [carritoState, setCarritoState] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();
  const { locale } = useTranslation();

  // Load data from localStorage and initialize cart
  useEffect(() => {
    try {
      const savedBooking = localStorage.getItem("bookingData");
      const savedCart = localStorage.getItem("carritoState");
      
      let cart: any[] = [];
      let hasCartStorage = false;

      if (savedCart !== null) {
        hasCartStorage = true;
        try {
          const parsed = JSON.parse(savedCart);
          if (Array.isArray(parsed)) {
            const todayIso = new Date().toISOString().split("T")[0];
            cart = parsed.map((it: any) => {
              const isEvt = Boolean(it.isEvent || it.tipo === "evento" || it.eventId);
              const hasFixedDate = it.hasFixedDate ?? Boolean(it.eventFixedDate || it.eventDoc?.date);
              const hasFixedTime = it.hasFixedTime ?? Boolean(it.eventFixedTime || it.eventDoc?.time);
              const dateVal = it.date || it.fecha || (isEvt ? todayIso : "");
              const timeVal = it.time || it.hora || (isEvt ? "10:00" : "");
              return {
                ...it,
                isEvent: isEvt,
                tipo: it.tipo || (isEvt ? "evento" : it.tourId || it.tourDoc ? "tour" : "traslado"),
                hasFixedDate,
                hasFixedTime,
                date: dateVal,
                fecha: dateVal,
                time: timeVal,
                hora: timeVal,
              };
            });
            localStorage.setItem("carritoState", JSON.stringify(cart));
          }
        } catch {}
      }

      if (!hasCartStorage && savedBooking) {
        try {
          const parsed = JSON.parse(savedBooking);
          setBookingData(parsed);
          const initialPickup = parsed.pickupAddress || parsed.originLabel || parsed.origen || parsed.originKey || (parsed.transferDoc?.from) || "";
          const initialDropoff = parsed.dropoffAddress || parsed.destinationLabel || parsed.destino || parsed.destinationKey || (parsed.transferDoc?.to) || "";
          const isEvt = Boolean(parsed.isEvent || parsed.tipo === "evento" || parsed.eventId);
          const todayIso = new Date().toISOString().split("T")[0];
          const initialItem = {
            ...parsed,
            id: parsed.id || Date.now(),
            tipo: parsed.tipo || (isEvt ? "evento" : parsed.tourId || parsed.tourDoc ? "tour" : "traslado"),
            isEvent: isEvt,
            passengers: Number(parsed.passengers || parsed.pasajeros || 1),
            pasajeros: Number(parsed.passengers || parsed.pasajeros || 1),
            date: parsed.date || parsed.fecha || (isEvt ? todayIso : ""),
            fecha: parsed.date || parsed.fecha || (isEvt ? todayIso : ""),
            time: parsed.time || parsed.hora || (isEvt ? "10:00" : ""),
            hora: parsed.time || parsed.hora || (isEvt ? "10:00" : ""),
            hasFixedDate: parsed.hasFixedDate ?? Boolean(parsed.eventFixedDate || parsed.eventDoc?.date),
            hasFixedTime: parsed.hasFixedTime ?? Boolean(parsed.eventFixedTime || parsed.eventDoc?.time),
            origen: parsed.origen || parsed.originKey || "",
            destino: parsed.destino || parsed.destinationKey || "",
            originLabel: parsed.originLabel || parsed.origen || "",
            destinationLabel: parsed.destinationLabel || parsed.destino || "",
            pickupAddress: initialPickup,
            dropoffAddress: initialDropoff,
            vehiculo: parsed.vehiculo || parsed.vehicleType || "coche",
            vehicleType: parsed.vehiculo || parsed.vehicleType || "coche",
            totalPrice: parsed.totalPrice || parsed.basePrice || 0,
            basePrice: parsed.basePrice || parsed.totalPrice || 0,
            serviceLabel: parsed.serviceLabel || (parsed.origen && parsed.destino ? `${parsed.origen} → ${parsed.destino}` : ""),
          };
          cart = [initialItem];
          localStorage.setItem("carritoState", JSON.stringify(cart));
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("cart-updated"));
          }
        } catch {}
      }

      setCarritoState(cart);
    } catch (e) {
      console.error("Error loading checkout data", e);
    }
  }, []);

  // Compute items for the summary & forms
  const items = useMemo(() => {
    const list = [...carritoState];
    
    // Recalculate price dynamically for each item to handle passenger count and time changes
    return list.map(item => {
      let base = 0;
      let nightCharge = 0;
      let bulkyLuggageSurcharge = 0;

      const pax = Number(item.passengers || item.pasajeros || 1);
      const veh = item.vehiculo || item.vehicle || item.vehicleType || (pax > 6 ? "van" : pax > 4 ? "minivan" : "coche");
      
      if (item.tipo === "tour" || item.isTourQuick || item.isEvent) {
        if (item.isEvent && typeof item.pricePerPerson === "number") {
          base = item.pricePerPerson * pax;
        } else if (item.tourDoc) {
          base = computePriceForPax(pax, item.tourDoc) || Number(item.basePrice || item.totalPrice || 0);
        } else if (item.tourData) {
          base = computePriceForPax(pax, item.tourData) || Number(item.basePrice || item.totalPrice || 0);
        } else {
          base = Number(item.basePrice || item.totalPrice || 0);
        }
      } else {
        const from = item.origen || item.originKey;
        const to = item.destino || item.destinationKey;
        if (item.transferDoc) {
          base = computeFromTransferDoc(pax, item.transferDoc, veh);
        } else if (from && to) {
          const tPrice = calcBaseTransferPrice(from, to, pax, veh);
          if (typeof tPrice === "number") base = tPrice;
          else base = Number(item.basePrice || item.totalPrice || 0);
        } else {
          base = Number(item.basePrice || item.totalPrice || 0);
        }
      }

      const itemTime = item.time || item.hora;
      if (itemTime && isNightTime(itemTime)) {
        nightCharge = 5;
      }
      
      if (Number(item.luggage23kg || 0) > 3) {
        bulkyLuggageSurcharge = 10;
      }

      const total = base + nightCharge + bulkyLuggageSurcharge;
      
      return {
        ...item,
        passengers: pax,
        pasajeros: pax,
        pickupAddress: item.pickupAddress || item.originLabel || item.origen || item.originKey || (item.transferDoc?.from) || "",
        dropoffAddress: item.dropoffAddress || item.destinationLabel || item.destino || item.destinationKey || (item.transferDoc?.to) || "",
        basePrice: base,
        totalPrice: total > 0 ? total : item.totalPrice,
        nightCharge,
        bulkyLuggageSurcharge
      };
    });
  }, [carritoState, bookingData]);

  // Pricing calculation logic
  const getDepositPercent = (item: any): number => {
    const tipo = (item?.tipo || item?.quickType || item?.tourDoc?.type || "").toLowerCase();
    if (tipo === "tour" || item?.isTourQuick || item?.tourId || item?.tourDoc) return 0.2;
    return 0.1; // transfer
  };

  const totals = useMemo(() => {
    let total = 0;
    let deposit = 0;
    items.forEach(item => {
      const itemTotal = Number(item.totalPrice || 0);
      total += itemTotal;
      deposit += itemTotal * getDepositPercent(item);
    });
    return { total, deposit: Math.round(deposit * 100) / 100 };
  }, [items]);

  // Tracking: InitiateCheckout (cuando el cliente ingresa al checkout con servicios)
  const hasTrackedCheckoutRef = useRef(false);
  useEffect(() => {
    if (items.length > 0 && !hasTrackedCheckoutRef.current) {
      hasTrackedCheckoutRef.current = true;
      trackInitiateCheckout({
        num_items: items.length,
        content_ids: items.map((it) => String(it.id || it.serviceLabel || it.tipo || "servicio")),
        contents: items.map((it) => ({
          id: String(it.id || it.serviceLabel || it.tipo || "servicio"),
          name: it.serviceLabel || it.serviceSubLabel || it.tourTitle || it.tipo || "Servicio",
          quantity: 1,
          item_price: Number(it.totalPrice || 0),
        })),
        value: totals.total,
        currency: "EUR",
      });
    }
  }, [items, totals.total]);

  const updateContactData = (fields: any) => {
    setBookingData((prev: any) => ({ ...prev, ...fields }));
  };

  const updateItemDetail = (id: any, fields: any) => {
    // Clear field errors dynamically
    setErrors((prev) => {
      const copy = { ...prev };
      Object.keys(fields).forEach((f) => {
        delete copy[`item_${activeItemIndex}_${f}`];
        if (f === "passengers" || f === "pasajeros") delete copy[`item_${activeItemIndex}_passengers`];
        if (f === "pickupAddress") delete copy[`item_${activeItemIndex}_pickup`];
        if (f === "dropoffAddress") delete copy[`item_${activeItemIndex}_dropoff`];
        if (f === "flightNumber") delete copy[`item_${activeItemIndex}_flight`];
        if (f === "date" || f === "fecha") delete copy[`item_${activeItemIndex}_date`];
        if (f === "time" || f === "hora") delete copy[`item_${activeItemIndex}_time`];
        if (f === "ninosMenores9") delete copy[`item_${activeItemIndex}_ninosMenores9`];
      });
      return copy;
    });

    setCarritoState((prev) => {
      const next = prev.map((item, idx) => {
        const matchesId = item.id === id || String(item.id) === String(id);
        const matchesIdx = idx === activeItemIndex;
        if (matchesId || (!item.id && matchesIdx)) {
          const paxVal = fields.passengers !== undefined 
            ? Number(fields.passengers) 
            : (fields.pasajeros !== undefined ? Number(fields.pasajeros) : Number(item.passengers || item.pasajeros || 1));
          
          let autoVeh = fields.vehiculo || fields.vehicle || fields.vehicleType || item.vehiculo || item.vehicle || item.vehicleType || "coche";
          if (paxVal > 6) autoVeh = "van";
          else if (paxVal > 4 && autoVeh === "coche") autoVeh = "minivan";

          return {
            ...item,
            ...fields,
            passengers: paxVal,
            pasajeros: paxVal,
            vehiculo: autoVeh,
            vehicle: autoVeh,
            vehicleType: autoVeh,
            ...(fields.ninos !== undefined ? { ninos: Number(fields.ninos) } : {}),
            ...(fields.ninosMenores9 !== undefined ? { ninosMenores9: fields.ninosMenores9 } : {}),
            ...(fields.date ? { fecha: fields.date, date: fields.date } : {}),
            ...(fields.fecha ? { date: fields.fecha, fecha: fields.fecha } : {}),
            ...(fields.time ? { hora: fields.time, time: fields.time } : {}),
            ...(fields.hora ? { time: fields.hora, hora: fields.hora } : {}),
          };
        }
        return item;
      });

      const todayStr = new Date().toISOString().split("T")[0];

      // If outbound/main transfer changes luggage or date, return transfer must have at least that amount & date
      const adjusted = next.map((item) => {
        if (item.tipo === "traslado" && item.isReturn) {
          const mainTr = next.find((it) => it.tipo === "traslado" && !it.isReturn) || next[0];
          const min23 = Number(mainTr?.luggage23kg || 0);
          const min10 = Number(mainTr?.luggage10kg || 0);
          const current23 = item.luggage23kg !== undefined ? Number(item.luggage23kg) : min23;
          const current10 = item.luggage10kg !== undefined ? Number(item.luggage10kg) : min10;

          const mainDate = (mainTr?.date || mainTr?.fecha || todayStr).slice(0, 10);
          const currentDate = (item.date || item.fecha || "").slice(0, 10);
          const validDate = (!currentDate || (mainDate && currentDate < mainDate)) ? mainDate : currentDate;

          return {
            ...item,
            date: validDate,
            fecha: validDate,
            luggage23kg: Math.max(min23, current23),
            luggage10kg: Math.max(min10, current10),
          };
        }
        return item;
      });

      try {
        localStorage.setItem("carritoState", JSON.stringify(adjusted));
        if (typeof window !== "undefined") window.dispatchEvent(new Event("cart-updated"));
      } catch {}
      return adjusted;
    });
    if (bookingData && activeItemIndex === 0) {
       setBookingData((prev: any) => ({ ...prev, ...fields }));
    }
  };

  const updateAllItemsDetail = (fields: any) => {
    // Clear all field errors dynamically
    setErrors((prev) => {
      const copy = { ...prev };
      items.forEach((_, idx) => {
        Object.keys(fields).forEach((f) => {
          delete copy[`item_${idx}_${f}`];
          if (f === "passengers" || f === "pasajeros") delete copy[`item_${idx}_passengers`];
          if (f === "pickupAddress") delete copy[`item_${idx}_pickup`];
          if (f === "dropoffAddress") delete copy[`item_${idx}_dropoff`];
          if (f === "flightNumber") delete copy[`item_${idx}_flight`];
          if (f === "ninosMenores9") delete copy[`item_${idx}_ninosMenores9`];
        });
      });
      return copy;
    });

    // NOTE: NEVER broadcast date, fecha, time, hora, luggage23kg, luggage10kg, flightNumber, pickupAddress, dropoffAddress across all items
    const { date, fecha, time, hora, luggage23kg, luggage10kg, flightNumber, pickupAddress, dropoffAddress, ...sharedFields } = fields;

    setCarritoState((prev) => {
      const next = prev.map(item => {
        const paxVal = sharedFields.passengers !== undefined 
          ? Number(sharedFields.passengers) 
          : (sharedFields.pasajeros !== undefined ? Number(sharedFields.pasajeros) : Number(item.passengers || item.pasajeros || 1));
        
        let autoVeh = sharedFields.vehiculo || sharedFields.vehicle || sharedFields.vehicleType || item.vehiculo || item.vehicle || item.vehicleType || "coche";
        if (paxVal > 6) autoVeh = "van";
        else if (paxVal > 4 && autoVeh === "coche") autoVeh = "minivan";

        return {
          ...item,
          ...sharedFields,
          passengers: paxVal,
          pasajeros: paxVal,
          vehiculo: autoVeh,
          vehicle: autoVeh,
          vehicleType: autoVeh,
          ...(sharedFields.ninos !== undefined ? { ninos: Number(sharedFields.ninos) } : {}),
          ...(sharedFields.ninosMenores9 !== undefined ? { ninosMenores9: sharedFields.ninosMenores9 } : {}),
        };
      });
      try {
        localStorage.setItem("carritoState", JSON.stringify(next));
        if (typeof window !== "undefined") window.dispatchEvent(new Event("cart-updated"));
      } catch {}
      return next;
    });
    if (bookingData) {
      setBookingData((prev: any) => ({ ...prev, ...sharedFields }));
    }
  };

  const handleAddQuote = (newItem: any) => {
    setCarritoState(prev => {
      let baseList = [...prev];
      if (baseList.length === 0) {
        try {
          const stored = localStorage.getItem("carritoState");
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed) && parsed.length > 0) {
              baseList = parsed;
            }
          }
        } catch {}
      }
      if (baseList.length === 0 && bookingData) {
        const initialPickup = bookingData.pickupAddress || bookingData.originLabel || bookingData.origen || bookingData.originKey || (bookingData.transferDoc?.from) || "";
        const initialDropoff = bookingData.dropoffAddress || bookingData.destinationLabel || bookingData.destino || bookingData.destinationKey || (bookingData.transferDoc?.to) || "";
        baseList = [{
          ...bookingData,
          id: bookingData.id || 1,
          tipo: bookingData.tipo || (bookingData.isEvent || bookingData.tourId || bookingData.tourDoc ? "tour" : "traslado"),
          passengers: Number(bookingData.passengers || bookingData.pasajeros || 1),
          pasajeros: Number(bookingData.passengers || bookingData.pasajeros || 1),
          date: bookingData.date || bookingData.fecha || "",
          time: bookingData.time || bookingData.hora || "",
          origen: bookingData.origen || bookingData.originKey || "",
          destino: bookingData.destino || bookingData.destinationKey || "",
          originLabel: bookingData.originLabel || bookingData.origen || "",
          destinationLabel: bookingData.destinationLabel || bookingData.destino || "",
          pickupAddress: initialPickup,
          dropoffAddress: initialDropoff,
          vehiculo: bookingData.vehiculo || bookingData.vehicleType || "coche",
          vehicleType: bookingData.vehiculo || bookingData.vehicleType || "coche",
          totalPrice: bookingData.totalPrice || bookingData.basePrice || 0,
          basePrice: bookingData.basePrice || bookingData.totalPrice || 0,
          serviceLabel: bookingData.serviceLabel || (bookingData.origen && bookingData.destino ? `${bookingData.origen} → ${bookingData.destino}` : ""),
        }];
      }

      const baseItem = baseList.length > 0 ? baseList[0] : (bookingData || {});
      const fallbackPax = Number(baseItem.passengers || baseItem.pasajeros || 1);
      const fallbackNinos = Number(baseItem.ninos || 0);
      const fallbackNinosAges = baseItem.ninosMenores9 || "";
      const paxVal = Number(newItem.passengers || newItem.pasajeros || fallbackPax || 1);

      let autoVeh = newItem.vehiculo || newItem.vehicleType || baseItem.vehiculo || "coche";
      if (paxVal > 6) autoVeh = "van";
      else if (paxVal > 4 && autoVeh === "coche") autoVeh = "minivan";

      const isEvt = Boolean(newItem.isEvent || newItem.tipo === "evento" || newItem.eventId);
      const todayIso = new Date().toISOString().split("T")[0];
      const hasFixedDate = newItem.hasFixedDate ?? Boolean(newItem.eventFixedDate || newItem.eventDoc?.date);
      const hasFixedTime = newItem.hasFixedTime ?? Boolean(newItem.eventFixedTime || newItem.eventDoc?.time);

      const normalizedItem = {
        ...newItem,
        id: newItem.id || Date.now(),
        isEvent: isEvt,
        tipo: newItem.tipo || (isEvt ? "evento" : newItem.tourId ? "tour" : "traslado"),
        hasFixedDate,
        hasFixedTime,
        passengers: paxVal,
        pasajeros: paxVal,
        ninos: newItem.ninos !== undefined ? Number(newItem.ninos) : fallbackNinos,
        ninosMenores9: newItem.ninosMenores9 || fallbackNinosAges,
        date: newItem.date || newItem.fecha || (isEvt ? todayIso : (baseItem.date || baseItem.fecha || "")),
        fecha: newItem.date || newItem.fecha || (isEvt ? todayIso : (baseItem.date || baseItem.fecha || "")),
        time: newItem.time || newItem.hora || (isEvt ? "10:00" : (baseItem.time || baseItem.hora || "")),
        hora: newItem.time || newItem.hora || (isEvt ? "10:00" : (baseItem.time || baseItem.hora || "")),
        origen: newItem.origen || newItem.originKey || "",
        destino: newItem.destino || newItem.destinationKey || "",
        pickupAddress: newItem.pickupAddress || baseItem.dropoffAddress || baseItem.pickupAddress || "",
        dropoffAddress: newItem.dropoffAddress || baseItem.pickupAddress || baseItem.dropoffAddress || "",
        vehiculo: autoVeh,
        vehicle: autoVeh,
        vehicleType: autoVeh,
      };
      const next = [...baseList, normalizedItem];
      try {
        localStorage.setItem("carritoState", JSON.stringify(next));
        if (typeof window !== "undefined") window.dispatchEvent(new Event("cart-updated"));
      } catch {}
      setActiveItemIndex(next.length - 1);
      return next;
    });

    // Tracking: AddToCart al agregar nuevo servicio al carrito
    trackAddToCart({
      content_name: newItem.serviceLabel || newItem.serviceSubLabel || "Servicio añadido",
      content_category: newItem.tipo === "tour" ? "Tour" : "Transfer",
      value: Number(newItem.totalPrice || 0),
      currency: "EUR",
    });

    toast({
      title: locale === "es" ? "Servicio Añadido" : locale === "en" ? "Service Added" : "Service Ajouté",
      description: locale === "es" ? "Se ha añadido un nuevo servicio a tu reserva." : locale === "en" ? "A new service has been added to your booking." : "Un nouveau service a été ajouté à votre réservation.",
    });
  };

  const handleRemoveItem = (id: number | string) => {
    setCarritoState((prev) => {
      const next = prev.filter((item) => String(item.id) !== String(id));
      try {
        localStorage.setItem("carritoState", JSON.stringify(next));
        if (next.length === 0) {
          localStorage.removeItem("bookingData");
          localStorage.removeItem("carritoCotizaciones");
          setBookingData(null);
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("cart-updated"));
        }
      } catch {}
      return next;
    });

    setActiveItemIndex((prevIdx) => {
      const remaining = carritoState.filter((item) => String(item.id) !== String(id)).length;
      if (remaining === 0) return 0;
      return Math.max(0, Math.min(prevIdx, remaining - 1));
    });

    toast({
      title: locale === "es" ? "Servicio Eliminado" : locale === "en" ? "Service Removed" : "Service Supprimé",
      description: locale === "es" ? "El servicio ha sido eliminado de tu reserva." : locale === "en" ? "The service has been removed from your booking." : "Le service a été supprimé de votre réservation.",
    });
  };

  // Pre-configures a return transfer by inverting origin/destination & addresses
  const handleAddReturn = (sourceItem: any) => {
    const returnFrom = sourceItem.destino || sourceItem.destinationKey || "";
    const returnTo = sourceItem.origen || sourceItem.originKey || "";
    const returnFromLabel = sourceItem.destinationLabel || sourceItem.destino || "";
    const returnToLabel = sourceItem.originLabel || sourceItem.origen || "";

    const returnItem = {
      ...sourceItem,
      id: Date.now(),
      origen: returnFrom,
      destino: returnTo,
      originKey: returnFrom,
      destinationKey: returnTo,
      originLabel: returnFromLabel,
      destinationLabel: returnToLabel,
      pickupAddress: sourceItem.dropoffAddress || "",
      dropoffAddress: sourceItem.pickupAddress || "",
      date: sourceItem.date || sourceItem.fecha || "",
      time: sourceItem.time || sourceItem.hora || "",
      flightNumber: "",
      specialRequests: "",
      passengers: Number(sourceItem.passengers || sourceItem.pasajeros || 1),
      pasajeros: Number(sourceItem.passengers || sourceItem.pasajeros || 1),
      ninos: Number(sourceItem.ninos || 0),
      ninosMenores9: sourceItem.ninosMenores9 || "",
      vehiculo: sourceItem.vehiculo || sourceItem.vehicleType || "coche",
      serviceLabel: returnFromLabel && returnToLabel
        ? `${returnFromLabel} → ${returnToLabel}`
        : `${locale === "es" ? "Regreso" : locale === "en" ? "Return" : "Retour"}: ${sourceItem.serviceLabel || ""}`,
      serviceSubLabel: `Traslado: ${returnFromLabel || returnFrom} → ${returnToLabel || returnTo}`,
      isReturn: true,
    };
    handleAddQuote(returnItem);
    setIsAddModalOpen(false);
  };

  const validateStep = (s: number) => {
    const newErrors: Record<string, string> = {};
    const errorServiceIndexes: number[] = [];
    const reqText = locale === 'es' ? "Requerido" : locale === 'fr' ? "Requis" : "Required";
    const dirReqText = locale === 'es' ? "Dirección requerida" : locale === 'fr' ? "Adresse requise" : "Address required";
    const flightReqText = locale === 'es' ? "Número de vuelo requerido" : locale === 'fr' ? "Numéro de vol requis" : "Flight number required";
    const dateReqText = locale === 'es' ? "Fecha requerida" : locale === 'fr' ? "Date requise" : "Date required";
    const timeReqText = locale === 'es' ? "Hora requerida" : locale === 'fr' ? "Heure requise" : "Time required";
    const agesReqText = locale === 'es' ? "Las edades son requeridas" : locale === 'fr' ? "Âges des enfants requis" : "Children ages required";

    if (s === 1) {
      if (!bookingData?.contactName?.trim()) newErrors.contactName = locale === 'es' ? "El nombre es obligatorio" : locale === 'fr' ? "Le nom est obligatoire" : "Name is required";
      
      if (!bookingData?.contactEmail?.trim()) {
        newErrors.contactEmail = locale === 'es' ? "El email es obligatorio" : locale === 'fr' ? "L'email est obligatoire" : "Email is required";
      } else {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!emailRegex.test(String(bookingData.contactEmail))) {
          newErrors.contactEmail = locale === 'es' ? "Formato de email inválido" : locale === 'fr' ? "Format d'email invalide" : "Invalid email format";
        }
      }

      if (!bookingData?.contactPhone?.trim()) {
        newErrors.contactPhone = locale === 'es' ? "El teléfono es obligatorio" : locale === 'fr' ? "Le téléphone est obligatoire" : "Phone is required";
      } else {
        if (String(bookingData.contactPhone).replace(/\D/g, "").length < 6) {
          newErrors.contactPhone = locale === 'es' ? "Teléfono inválido" : locale === 'fr' ? "Téléphone invalide" : "Invalid phone number";
        }
      }
    } else if (s === 2) {
      items.forEach((item, idx) => {
        let hasItemError = false;
        const isEvent = Boolean(item.isEvent || item.tipo === "evento" || item.eventId);
        
        // Direcciones
        const needsAddresses = !isEvent; 
        if (needsAddresses) {
          if (!item.pickupAddress?.trim()) {
            newErrors[`item_${idx}_pickup`] = dirReqText;
            hasItemError = true;
          }
          if (!item.dropoffAddress?.trim()) {
            newErrors[`item_${idx}_dropoff`] = dirReqText;
            hasItemError = true;
          }
        }

        // Vuelo
        const explicitFlightReq = 
          item.requireFlightInfo === true || 
          item.requireFlightNumber === true || 
          item.requireFlightTimes === true || 
          item.transferDoc?.requireFlightInfo === true || 
          item.transferDoc?.requireFlightNumber === true ||
          item.tourDoc?.requirements?.requireFlightNumber === true ||
          item.tourData?.requirements?.requireFlightNumber === true;

        if (explicitFlightReq && !item.flightNumber?.trim()) {
          newErrors[`item_${idx}_flight`] = flightReqText;
          hasItemError = true;
        }

        // Básicos
        if (isEvent) {
          // Los eventos con fecha fija o sin fecha requerida no deben bloquear al usuario
          if (!item.date) {
            const fallbackDate = item.eventDate || item.tourDoc?.date || item.eventDoc?.date || new Date().toISOString().split("T")[0];
            item.date = fallbackDate;
            item.fecha = fallbackDate;
          }
          if (!item.time) {
            const fallbackTime = item.eventTime || item.tourDoc?.time || item.eventDoc?.time || "10:00";
            item.time = fallbackTime;
            item.hora = fallbackTime;
          }
        } else {
          if (!item.date) {
            newErrors[`item_${idx}_date`] = dateReqText;
            hasItemError = true;
          }
          if (!item.time) {
            newErrors[`item_${idx}_time`] = timeReqText;
            hasItemError = true;
          }
        }
        if (!item.passengers || Number(item.passengers) <= 0) {
          newErrors[`item_${idx}_passengers`] = reqText;
          hasItemError = true;
        } else if (isEvent && typeof item.availableSpots === 'number' && Number(item.passengers) > item.availableSpots) {
          newErrors[`item_${idx}_passengers`] = locale === 'es' 
            ? `Solo quedan ${item.availableSpots} cupos disponibles`
            : locale === 'fr'
            ? `Il ne reste que ${item.availableSpots} places disponibles`
            : `Only ${item.availableSpots} spots available`;
          hasItemError = true;
        }
        
        if (Number(item.ninos) > 0 && !item.ninosMenores9?.trim()) {
          newErrors[`item_${idx}_ninosMenores9`] = agesReqText;
          hasItemError = true;
        }

        if (hasItemError) {
          errorServiceIndexes.push(idx);
        }
      });
    }
    setErrors(newErrors);
    return {
      isValid: Object.keys(newErrors).length === 0,
      errorServiceIndexes,
    };
  };

  const handleNext = () => {
    const { isValid, errorServiceIndexes } = validateStep(step);
    if (isValid) {
      // Tracking: Lead cuando el usuario completa el Paso 1 (Datos de contacto válidos)
      if (step === 1) {
        trackLead({
          content_name: "Checkout - Contacto completado",
          value: totals.total,
          currency: "EUR",
        });
      }

      setStep(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      if (step === 2 && errorServiceIndexes && errorServiceIndexes.length > 0) {
        // Switch to the first service that has an error
        setActiveItemIndex(errorServiceIndexes[0]);

        const serviceNames = errorServiceIndexes.map((idx) => {
          const it = items[idx];
          if (it?.tipo === "tour") {
            return `Tour ${idx + 1}`;
          }
          return `Traslado ${idx + 1}${it?.isReturn ? " (Regreso)" : ""}`;
        });

        const desc = locale === "es"
          ? `Faltan datos obligatorios en: ${serviceNames.join(", ")}. Por favor revísalos para continuar.`
          : locale === "fr"
          ? `Informations obligatoires manquantes dans : ${serviceNames.join(", ")}. Veuillez les vérifier.`
          : `Required information missing in: ${serviceNames.join(", ")}. Please check them to continue.`;

        toast({
          title: locale === "es" ? "Campos requeridos pendientes" : locale === "fr" ? "Champs obligatoires manquants" : "Missing required fields",
          description: desc,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: locale === "es" ? "Campos faltantes" : locale === "fr" ? "Champs manquants" : "Missing fields",
        description: locale === "es" ? "Por favor completa todos los campos obligatorios." : locale === "fr" ? "Veuillez remplir tous les champs obligatoires." : "Please fill in all required fields.",
        variant: "destructive",
      });
    }
  };

  const handleBack = () => {
    setStep(prev => prev - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirm = async (method: string, payFull: boolean) => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      // Tracking: AddPaymentInfo cuando el cliente confirma método y procede a pagar
      trackAddPaymentInfo({
        value: payFull ? totals.total : totals.deposit,
        currency: "EUR",
        payment_method: method,
      });

      // Build a rich Mollie description from all services
      const serviceNames = items.map(it => {
        const label = it.serviceSubLabel || it.serviceLabel || it.tourTitle || it.tourDoc?.title;
        const date = it.date ? ` (${it.date})` : "";
        return label ? `${label}${date}` : it.tipo === "tour" ? `Tour${date}` : `Traslado${date}`;
      });
      const mollieDescription = serviceNames.length > 1
        ? `Redeservi Europa: ${serviceNames.join(" | ")}`
        : `Redeservi Europa: ${serviceNames[0] || "Reserva"}`;

      const payload = {
        amount: payFull ? totals.total : totals.deposit,
        description: mollieDescription.slice(0, 255), // Mollie max 255 chars
        carrito: items,
        contact: {
          name: bookingData?.contactName,
          phone: bookingData?.contactPhone,
          email: bookingData?.contactEmail,
          referralSource: bookingData?.referralSource || "",
        },
        referralSource: bookingData?.referralSource || "",
        method: method,
        payFullNow: payFull,
        locale: locale || "es",
      };

      // Save payload to localStorage for the gracias page fallback
      try {
        localStorage.setItem("lastCheckoutPayload", JSON.stringify({
          items,
          contact: payload.contact,
          amountNow: payload.amount,
          payFullNow: payFull,
          paymentMethod: method,
          locale: locale || "es",
        }));
      } catch {}


      const res = await fetch("/api/mollie/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.checkoutUrl) {
        if (data.id) {
          try {
            localStorage.setItem("lastPaymentId", data.id);
          } catch {}
        }
        window.location.href = data.checkoutUrl;
      } else {
        throw new Error(data.error || "Error al crear el pago");
      }
    } catch (e: any) {
      toast({
        title: "Error",
        description: e.message || "No se pudo procesar la reserva. Reintenta.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const steps = [
    { id: 1, label: "Contacto" },
    { id: 2, label: "Detalles" },
    { id: 3, label: "Pago" },
  ];

  return (
    <div className="min-h-screen bg-[#F5F5DC]/30 flex flex-col">
      <Header />
      
      {/* Hidden H1 for SEO */}
      <h1 className="sr-only">Checkout - Confirmación de Reserva | REDESERVI PARIS</h1>

      <main className="flex-grow pt-40 pb-12 lg:pt-48 container mx-auto px-4 max-w-7xl">
        {items.length === 0 ? (
          <EmptyCartState onAddService={() => setIsAddModalOpen(true)} />
        ) : (
          <div className="flex flex-col lg:flex-row gap-8 h-full items-start w-full">
            {/* Left Column: Steps and Form (order-2 on mobile, order-1 on desktop) */}
            <div className="order-2 lg:order-1 flex-grow w-full lg:w-2/3 space-y-8">
              {/* Step Indicator */}
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-[#4A0E0E]/10">
                {steps.map((s, idx) => (
                  <div key={s.id} className="flex items-center flex-1 last:flex-none">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${
                        step >= s.id ? "bg-[#4A0E0E] text-white" : "bg-muted text-muted-foreground"
                      }`}>
                        {step > s.id ? <Check className="w-5 h-5" /> : s.id}
                      </div>
                      <span className={`hidden sm:inline font-bold ${step >= s.id ? "text-[#4A0E0E]" : "text-muted-foreground"}`}>
                        {s.label}
                      </span>
                    </div>
                    {idx < steps.length - 1 && (
                      <div className="flex-grow mx-4 h-[2px] bg-muted relative overflow-hidden">
                        <div 
                          className="absolute inset-0 bg-[#4A0E0E] transition-all duration-500" 
                          style={{ width: step > s.id ? "100%" : "0%" }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Form Card */}
              <Card className="border-none shadow-xl overflow-hidden bg-white/90 backdrop-blur-sm min-h-[500px]">
                <CardContent className="p-8 md:p-12">
                  <>
                    {step === 1 && (
                      <div
                        key="step1"
                        className="animate-in fade-in slide-in-from-left-4 duration-300"
                      >
                        <StepContact 
                          data={bookingData || {}} 
                          updateData={updateContactData} 
                          onNext={handleNext}
                          errors={errors}
                        />
                      </div>
                    )}
                    {step === 2 && (
                      <div
                        key="step2"
                        className="animate-in fade-in slide-in-from-right-4 duration-300"
                      >
                        <StepServiceDetails 
                          items={items} 
                          updateItem={updateItemDetail}
                          updateAllItems={updateAllItemsDetail} 
                          onNext={handleNext} 
                          onBack={handleBack}
                          errors={errors}
                          activeItemIndex={activeItemIndex}
                          setActiveItemIndex={setActiveItemIndex}
                          onRemoveItem={handleRemoveItem}
                          onAddService={() => setIsAddModalOpen(true)}
                          onAddReturn={handleAddReturn}
                        />
                      </div>
                    )}
                    {step === 3 && (
                      <div
                        key="step3"
                        className="animate-in fade-in slide-in-from-right-4 duration-300"
                      >
                        <StepPayment 
                          onBack={handleBack} 
                          onConfirm={handleConfirm}
                          isProcessing={isProcessing}
                          deposit={totals.deposit}
                          total={totals.total}
                        />
                      </div>
                    )}
                  </>
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Summary (order-1 on mobile, order-2 on desktop) */}
            <aside className="order-1 lg:order-2 w-full lg:w-1/3">
              <div className="sticky top-32">
                <CheckoutSummary 
                  items={items} 
                  total={totals.total} 
                  deposit={totals.deposit}
                  activeItemIndex={activeItemIndex}
                  setActiveItemIndex={setActiveItemIndex} 
                  onAddQuote={() => setIsAddModalOpen(true)}
                  onRemoveItem={handleRemoveItem}
                  onAddReturn={handleAddReturn}
                />
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
      <AddServiceModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        onAdd={handleAddQuote}
        currentItems={items}
      />
    </div>
  );
}
