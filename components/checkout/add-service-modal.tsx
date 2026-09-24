"use client";

import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Map, MapPin, Plane, Users, Calendar, Clock, Car, Info, RefreshCw } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { buildTransfersIndexes, getOriginLabel, getDestinationLabel, getAvailableDestinations, computeTransferPrice } from "@/sanity/lib/transfers";
import type { TransferDoc, TransfersIndexes } from "@/sanity/lib/transfers";
import { calcBaseTransferPrice, isNightTime } from "@/lib/pricing";
import { computePriceForPax } from "@/sanity/lib/price";
import { useTranslation } from "@/contexts/i18n-context";

type AddServiceModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (item: any) => void;
  currentItems?: any[];
};

export function AddServiceModal({ isOpen, onClose, onAdd, currentItems = [] }: AddServiceModalProps) {
  const { locale } = useTranslation();
  const [step, setStep] = useState<"type" | "details">("type");
  const [serviceType, setServiceType] = useState<"tour" | "traslado" | "evento" | null>(null);
  
  const [toursList, setToursList] = useState<any[]>([]);
  const [transfersList, setTransfersList] = useState<TransferDoc[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Transfer specific state
  const [origen, setOrigen] = useState("");
  const [destino, setDestino] = useState("");
  const [transfersIndexes, setTransfersIndexes] = useState<TransfersIndexes>({ byOrigin: {}, byPair: {}, originKeys: [] });

  // Common state
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [pasajeros, setPasajeros] = useState("1");
  const [vehiculo, setVehiculo] = useState("coche");

  // Tour specific state
  const [selectedTourSlug, setSelectedTourSlug] = useState("");

  // Reference item (first or previous service) for intelligent prefill
  const refItem = useMemo(() => {
    if (!currentItems || currentItems.length === 0) return null;
    return currentItems[0] || currentItems[currentItems.length - 1];
  }, [currentItems]);
  const lastItem = refItem;

  useEffect(() => {
    if (isOpen) {
      setStep("type");
      setServiceType(null);
      setSelectedTourSlug("");
      
      // Sincronización inmediata y síncrona con el servicio anterior
      if (refItem) {
        const prevPax = String(refItem.passengers || refItem.pasajeros || "1");
        const prevVeh = refItem.vehiculo || refItem.vehicleType || (Number(prevPax) > 6 ? "van" : Number(prevPax) > 4 ? "minivan" : "coche");
        const prevDate = refItem.date || refItem.fecha || "";
        const prevTime = refItem.time || refItem.hora || "";
        setPasajeros(prevPax);
        setVehiculo(prevVeh);
        setFecha(prevDate);
        setHora(prevTime);
      }

      const fetchData = async () => {
        setIsLoading(true);
        try {
          const [toursRes, transfersRes] = await Promise.all([
            fetch("/api/tours").then(r => r.json()),
            fetch("/api/transfers").then(r => r.json())
          ]);
          const tList = toursRes.tours || [];
          const trList = transfersRes.transfers || [];
          const idxs = buildTransfersIndexes(trList);
          
          setToursList(tList);
          setTransfersList(trList);
          setTransfersIndexes(idxs);

          // Si el servicio anterior fue traslado, prellenar la ruta invertida
          if (refItem) {
            const prevFrom = refItem.origen || refItem.originKey;
            const prevTo = refItem.destino || refItem.destinationKey;
            if (prevTo && idxs.originKeys.includes(prevTo)) {
              setOrigen(prevTo);
              const availableDests = getAvailableDestinations(idxs, prevTo);
              if (prevFrom && availableDests.includes(prevFrom)) {
                setDestino(prevFrom);
              } else if (availableDests.length > 0) {
                setDestino(availableDests[0]);
              }
            } else if (idxs.originKeys.length > 0) {
              setOrigen(idxs.originKeys[0]);
            }
          } else if (idxs.originKeys.length > 0) {
            setOrigen(idxs.originKeys[0]);
            setDestino("");
          }
        } catch (error) {
          console.error("Error fetching data for modal", error);
        } finally {
          setIsLoading(false);
        }
      };
      
      fetchData();
    }
  }, [isOpen, refItem]);

  const handleSelectType = (type: "tour" | "traslado" | "evento") => {
    setServiceType(type);
    setStep("details");
  };

  // Cálculo en vivo del precio
  const calculatedPrice = useMemo(() => {
    const pax = Number(pasajeros || 1);
    let base = 0;
    let nightCharge = 0;

    if (serviceType === "traslado") {
      if (origen && destino) {
        const p = computeTransferPrice(transfersIndexes, origen, destino, pax, vehiculo);
        if (typeof p === "number" && p > 0) {
          base = p;
        } else {
          const fallbackP = calcBaseTransferPrice(origen, destino, pax, vehiculo);
          if (typeof fallbackP === "number") base = fallbackP;
        }
      }
    } else if (serviceType === "tour" || serviceType === "evento") {
      const tourDoc = toursList.find(t => t.slug?.current === selectedTourSlug || t.title === selectedTourSlug || t.slug === selectedTourSlug);
      if (tourDoc) {
        if (serviceType === "evento") {
          const ppp = tourDoc?.pricePerPerson || tourDoc?.booking?.startingPriceEUR || 0;
          base = ppp * pax;
        } else {
          base = computePriceForPax(pax, tourDoc) || Number(tourDoc?.booking?.startingPriceEUR || 0);
        }
      }
    }

    if (hora && isNightTime(hora)) {
      nightCharge = 5;
    }

    const total = base > 0 ? base + nightCharge : 0;
    const depositPct = serviceType === "tour" || serviceType === "evento" ? 0.2 : 0.1;
    const deposit = Math.round(total * depositPct * 100) / 100;
    const remaining = total - deposit;

    return { base, nightCharge, total, deposit, remaining };
  }, [serviceType, origen, destino, pasajeros, vehiculo, hora, selectedTourSlug, toursList, transfersIndexes]);

  const handleAdd = () => {
    const paxNum = Number(pasajeros) || Number(refItem?.passengers || refItem?.pasajeros || 1);
    const ninosNum = Number(refItem?.ninos || 0);
    const ninosAges = refItem?.ninosMenores9 || "";

    let newItem: any = {
      id: Date.now(),
      fecha,
      date: fecha,
      hora,
      time: hora,
      pasajeros: paxNum,
      passengers: paxNum,
      vehiculo,
      vehicle: vehiculo,
      vehicleType: vehiculo,
      ninos: ninosNum,
      ninosMenores9: ninosAges,
      tipo: serviceType === "evento" ? "tour" : serviceType,
      isEvent: serviceType === "evento",
      pickupAddress: refItem ? (refItem.dropoffAddress || refItem.pickupAddress || "") : "",
      dropoffAddress: refItem ? (refItem.pickupAddress || refItem.dropoffAddress || "") : "",
      totalPrice: calculatedPrice.total,
      nightCharge: calculatedPrice.nightCharge,
    };

    if (serviceType === "traslado") {
      if (!origen || !destino) return;
      const transferDoc = transfersIndexes.byPair[`${origen}__${destino}`];
      const origLabel = getOriginLabel(transfersIndexes, origen) || origen;
      const destLabel = getDestinationLabel(transfersIndexes, origen, destino) || destino;
      const isReverse = Boolean(lastItem && (origen === lastItem.destino || origen === lastItem.destinationKey));
      
      const pickup = isReverse && lastItem?.dropoffAddress 
        ? lastItem.dropoffAddress 
        : origLabel;
      const dropoff = isReverse && lastItem?.pickupAddress 
        ? lastItem.pickupAddress 
        : destLabel;

      newItem = {
        ...newItem,
        tipoReserva: "traslado",
        origen,
        destino,
        originKey: origen,
        destinationKey: destino,
        originLabel: origLabel,
        destinationLabel: destLabel,
        pickupAddress: pickup,
        dropoffAddress: dropoff,
        transferDoc,
        isReturn: isReverse,
        serviceLabel: `${origLabel} → ${destLabel}`,
        serviceSubLabel: `Traslado: ${origLabel} → ${destLabel}`,
      };
    } else {
      if (!selectedTourSlug) return;
      const tourDoc = toursList.find(t => t.slug?.current === selectedTourSlug || t.title === selectedTourSlug || t.slug === selectedTourSlug);
      newItem = {
        ...newItem,
        tipoReserva: "tour",
        selectedTourSlug,
        tourDoc,
        tourTitle: tourDoc?.title,
        serviceLabel: tourDoc?.title || "Tour",
        serviceSubLabel: `Tour: ${tourDoc?.title || "Tour"}`,
      };
      if (serviceType === "evento") {
        const todayIso = new Date().toISOString().split("T")[0];
        newItem.isEvent = true;
        newItem.tipo = "evento";
        newItem.eventId = tourDoc?._id || tourDoc?.id;
        newItem.capacity = tourDoc?.capacity;
        newItem.availableSpots = tourDoc?.availableSpots;
        newItem.isSoldOut = tourDoc?.isSoldOut;
        newItem.pricePerPerson = tourDoc?.pricePerPerson || tourDoc?.booking?.startingPriceEUR || 0;
        newItem.date = tourDoc?.date || newItem.date || todayIso;
        newItem.fecha = tourDoc?.date || newItem.fecha || todayIso;
        newItem.time = tourDoc?.time || newItem.time || "10:00";
        newItem.hora = tourDoc?.time || newItem.hora || "10:00";
        newItem.hasFixedDate = Boolean(tourDoc?.date);
        newItem.hasFixedTime = Boolean(tourDoc?.time);
        if (tourDoc?.meetingPoint) {
          newItem.pickupAddress = tourDoc.meetingPoint;
        }
      }
    }

    onAdd(newItem);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[620px] max-h-[90vh] overflow-y-auto bg-white/95 backdrop-blur-md border-[#4A0E0E]/20">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display text-[#4A0E0E] text-center">
            {step === "type" ? "Añadir Nuevo Servicio" :
             serviceType === "traslado" ? "Detalles del Traslado" :
             serviceType === "tour" ? "Detalles del Tour" : "Detalles del Evento"}
          </DialogTitle>
          <DialogDescription className="text-center text-[#4A0E0E]/70">
            {step === "type"
              ? `Añade un nuevo servicio a tu compra${currentItems.length > 0 ? ` (ya tienes ${currentItems.length} servicio${currentItems.length > 1 ? 's' : ''})` : ""}.`
              : "Completa la información básica de este servicio."}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-[#4A0E0E] animate-spin" />
            <p className="text-sm font-medium text-[#4A0E0E]">Cargando servicios disponibles...</p>
          </div>
        ) : (
          <div className="py-4 space-y-6">
            {step === "type" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Traslado */}
                <button
                  onClick={() => handleSelectType("traslado")}
                  className="flex flex-col items-center justify-center p-5 rounded-2xl border border-[#4A0E0E]/15 bg-white/60 hover:bg-[#4A0E0E]/5 hover:border-[#4A0E0E] hover:shadow-md transition-all group cursor-pointer space-y-3 text-center"
                >
                  <div className="size-12 rounded-xl bg-[#4A0E0E]/10 flex items-center justify-center text-[#4A0E0E] group-hover:scale-110 transition-transform">
                    <Plane className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="font-bold text-[#4A0E0E] block">Traslado</span>
                    <span className="text-[11px] text-muted-foreground">Aeropuerto, estación o ciudad</span>
                  </div>
                </button>

                {/* Tour */}
                <button
                  onClick={() => handleSelectType("tour")}
                  className="flex flex-col items-center justify-center p-5 rounded-2xl border border-[#4A0E0E]/15 bg-white/60 hover:bg-[#4A0E0E]/5 hover:border-[#4A0E0E] hover:shadow-md transition-all group cursor-pointer space-y-3 text-center"
                >
                  <div className="size-12 rounded-xl bg-[#4A0E0E]/10 flex items-center justify-center text-[#4A0E0E] group-hover:scale-110 transition-transform">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="font-bold text-[#4A0E0E] block">Tour</span>
                    <span className="text-[11px] text-muted-foreground">París, Brujas, Disney y más</span>
                  </div>
                </button>

                {/* Evento */}
                <button
                  onClick={() => handleSelectType("evento")}
                  className="flex flex-col items-center justify-center p-5 rounded-2xl border border-[#4A0E0E]/15 bg-white/60 hover:bg-[#4A0E0E]/5 hover:border-[#4A0E0E] hover:shadow-md transition-all group cursor-pointer space-y-3 text-center"
                >
                  <div className="size-12 rounded-xl bg-[#4A0E0E]/10 flex items-center justify-center text-[#4A0E0E] group-hover:scale-110 transition-transform">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="font-bold text-[#4A0E0E]">Evento</span>
                    <span className="text-[11px] text-muted-foreground block">Fecha y hora fijas</span>
                  </div>
                </button>
              </div>
            )}

            {step === "details" && serviceType === "traslado" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Origen */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#4A0E0E]">Origen</label>
                    <Select value={origen} onValueChange={(val) => {
                      setOrigen(val);
                      const avail = getAvailableDestinations(transfersIndexes, val);
                      if (avail.length > 0 && !avail.includes(destino)) {
                        setDestino(avail[0]);
                      }
                    }}>
                      <SelectTrigger className="border-[#4A0E0E]/20 text-xs">
                        <SelectValue placeholder="Seleccionar origen" />
                      </SelectTrigger>
                      <SelectContent>
                        {transfersIndexes.originKeys.map((k) => (
                          <SelectItem key={k} value={k}>
                            {getOriginLabel(transfersIndexes, k) || k}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Destino */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#4A0E0E]">Destino</label>
                    <Select value={destino} onValueChange={setDestino} disabled={!origen}>
                      <SelectTrigger className="border-[#4A0E0E]/20 text-xs">
                        <SelectValue placeholder="Seleccionar destino" />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableDestinations(transfersIndexes, origen).map((k) => (
                          <SelectItem key={k} value={k}>
                            {getDestinationLabel(transfersIndexes, origen, k) || k}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {step === "details" && (serviceType === "tour" || serviceType === "evento") && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 max-h-[220px] overflow-y-auto p-1 custom-scrollbar">
                  {toursList
                    .filter(t => serviceType === "evento" ? t.isEvent : !t.isEvent)
                    .map(tour => {
                      const slugVal = tour.slug?.current || tour.slug || tour.title;
                      const isSelected = selectedTourSlug === slugVal || selectedTourSlug === tour.title;
                      return (
                        <Card 
                          key={tour._id} 
                          className={`cursor-pointer transition-all ${isSelected ? "border-[#4A0E0E] ring-2 ring-[#4A0E0E]/50 bg-[#4A0E0E]/5" : "border-[#4A0E0E]/10"}`}
                          onClick={() => {
                            setSelectedTourSlug(slugVal);
                            if (serviceType === "evento") {
                              if (tour.date) setFecha(tour.date);
                              if (tour.time) setHora(tour.time);
                            }
                          }}
                        >
                          <CardContent className="p-3 flex flex-col items-center justify-center text-center space-y-1">
                            <span className="font-bold text-xs text-[#4A0E0E]">{tour.title}</span>
                          </CardContent>
                        </Card>
                      );
                    })}
                </div>
              </div>
            )}

            {step === "details" && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-[#4A0E0E]/10">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-baseline">
                      <label className="text-xs font-bold text-[#4A0E0E]">Fecha</label>
                      {serviceType === "evento" && (
                        <span className="text-[10px] text-amber-800 font-bold">🔒 Fija</span>
                      )}
                    </div>
                    <Input 
                      type="date" 
                      min={new Date().toISOString().split("T")[0]} 
                      value={fecha} 
                      disabled={serviceType === "evento"}
                      onChange={e => {
                        if (serviceType === "evento") return;
                        setFecha(e.target.value);
                      }} 
                      className={`border-[#4A0E0E]/20 text-xs ${serviceType === "evento" ? "bg-gray-100/90 cursor-not-allowed opacity-90 font-medium" : ""}`} 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-baseline">
                      <label className="text-xs font-bold text-[#4A0E0E]">Hora</label>
                      {serviceType === "evento" && hora && (
                        <span className="text-[10px] text-amber-800 font-bold">🔒 Fija</span>
                      )}
                    </div>
                    <Input 
                      type="time" 
                      value={hora} 
                      disabled={serviceType === "evento" && Boolean(hora)}
                      onChange={e => {
                        if (serviceType === "evento" && Boolean(hora)) return;
                        setHora(e.target.value);
                      }} 
                      className={`border-[#4A0E0E]/20 text-xs ${serviceType === "evento" && Boolean(hora) ? "bg-gray-100/90 cursor-not-allowed opacity-90 font-medium" : ""}`} 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#4A0E0E]">Pasajeros</label>
                    <Select 
                      value={pasajeros} 
                      onValueChange={(val) => {
                        const num = Number(val);
                        let autoVeh = vehiculo;
                        if (num > 6) autoVeh = "van";
                        else if (num > 4 && autoVeh === "coche") autoVeh = "minivan";
                        setPasajeros(val);
                        setVehiculo(autoVeh);
                      }}
                    >
                      <SelectTrigger className="border-[#4A0E0E]/20 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
                          <SelectItem key={n} value={String(n)}>{n} {n === 1 ? 'pasajero' : 'pasajeros'}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#4A0E0E]">Vehículo</label>
                    <Select value={vehiculo} onValueChange={setVehiculo}>
                      <SelectTrigger className="border-[#4A0E0E]/20 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="coche" disabled={Number(pasajeros) > 4}>Coche (1-4)</SelectItem>
                        <SelectItem value="minivan" disabled={Number(pasajeros) > 6}>Minivan (1-6)</SelectItem>
                        <SelectItem value="van">Van (1-8)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Mensaje fijo de WhatsApp */}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/40 p-2.5 rounded-lg border border-dashed border-[#4A0E0E]/20">
                  <Info className="w-3.5 h-3.5 text-[#4A0E0E]" />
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

                {/* Desglose de Precio en Vivo */}
                {calculatedPrice.total > 0 && (
                  <div className="bg-[#4A0E0E]/5 p-3.5 rounded-xl border border-[#4A0E0E]/15 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center text-muted-foreground">
                      <span>Precio base ({pasajeros} pax):</span>
                      <span className="font-mono font-bold text-[#4A0E0E]">{calculatedPrice.base}€</span>
                    </div>
                    {calculatedPrice.nightCharge > 0 && (
                      <div className="flex justify-between items-center text-amber-700 font-medium">
                        <span>Recargo nocturno (21:00 - 06:00):</span>
                        <span className="font-mono">+{calculatedPrice.nightCharge}€</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-1.5 border-t border-[#4A0E0E]/10 font-bold text-sm text-[#4A0E0E]">
                      <span>Total de este servicio:</span>
                      <span className="font-mono">{calculatedPrice.total}€</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px] text-muted-foreground">
                      <span>Depósito a pagar hoy ({serviceType === 'tour' || serviceType === 'evento' ? '20%' : '10%'}):</span>
                      <span className="font-mono font-bold text-[#4A0E0E]">{calculatedPrice.deposit}€</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        <DialogFooter className="sm:justify-between pt-2">
          {step === "details" ? (
            <>
              <Button variant="outline" onClick={() => setStep("type")} className="border-[#4A0E0E]/20 text-[#4A0E0E]">
                Volver
              </Button>
              <Button 
                onClick={handleAdd} 
                disabled={serviceType === "traslado" ? (!origen || !destino) : (!selectedTourSlug)}
                className="bg-[#4A0E0E] hover:bg-[#3A0B0B] text-[#D4C483] font-bold"
              >
                Añadir a la Reserva {calculatedPrice.total > 0 ? `(${calculatedPrice.total}€)` : ""}
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={onClose} className="w-full sm:w-auto border-[#4A0E0E]/20 text-[#4A0E0E]">
              Cancelar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
