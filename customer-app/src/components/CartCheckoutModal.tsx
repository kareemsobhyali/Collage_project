import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  X,
  Trash2,
  Truck,
  ShoppingBag,
  MapPin,
  Phone,
  User,
  AlertCircle,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  Tag,
  Upload,
  Image as ImageIcon,
  Check,
  RotateCw,
  Plus,
  Minus,
  Wallet,
  Gift,
  Navigation,
  Copy,
  Crosshair,
  MapPinOff,
  ChevronDown,
  PowerOff,
  Map as MapIcon,
  Home,
  Building2,
  Briefcase,
  GraduationCap,
  Pencil,
  Sparkles,
  Search,
} from 'lucide-react';
import { api, getFullImageUrl, isBranchOpenByHours, sanitizePromoCodeValue } from '../services/api';
import { LocationPickerModal, type LocationPickerResult } from './LocationPickerModal';
import { requestPushPermission } from '../services/notifications';
import {
  formatAddressWithCoordinates,
  formatAddressWithZone,
  extractZoneFromAddress,
  stripZoneFromAddress,
  cleanAddressText,
  getDisplayAddress,
  getNearestLocationName,
  extractCoordinatesFromAddress,
  getStoredClientCoords,
  isBranchInDeliveryZone,
  cleanZoneName,
  extractZoneGeo,
  calculateDistanceMeters,
  isCustomerWithinZoneGeo,
  formatDistance,
} from '../services/campusLocations';

interface CartCheckoutModalProps {
  cart: any[];
  branch: any;
  user: any | null;
  groupCartDetails?: any;
  onUpdateCart: (newCart: any[]) => void;
  onRequireAuth: () => void;
  onOrderSuccess: (order: any) => void;
  onClose: () => void;
}

import {
  ADDRESS_QUICK_CHIPS,
  SAVE_ADDRESS_PRESETS,
  ORDER_NOTE_CHIPS,
  checkIsTimeInBranchHours,
  checkIsFreeDeliveryValid,
} from './checkout/checkoutUtils';
import { CheckoutDeliveryAndAddressSection } from './checkout/CheckoutDeliveryAndAddressSection';
import { CheckoutPaymentAndPromoSection } from './checkout/CheckoutPaymentAndPromoSection';
import { FinalOrderConfirmationStep } from './checkout/FinalOrderConfirmationStep';
import { DeliveryZonePickerModal } from './checkout/DeliveryZonePickerModal';
import { CheckoutAccordionSection } from './checkout/CheckoutAccordionSection';
import { CheckoutCartItemsSection } from './checkout/CheckoutCartItemsSection';

export { checkIsTimeInBranchHours, checkIsFreeDeliveryValid };

export const CartCheckoutModal: React.FC<CartCheckoutModalProps> = ({
  cart,
  branch,
  user,
  groupCartDetails,
  onUpdateCart,
  onRequireAuth,
  onOrderSuccess,
  onClose,
}) => {
  const [orderType, setOrderType] = useState<'DELIVERY' | 'PICKUP'>(
    branch.allowDelivery ? 'DELIVERY' : 'PICKUP'
  );

  // Scheduled order states
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledTime, setScheduledTime] = useState('12:30');

  // فحص حالة عمل الفرع بدقة (سواء مغلق مؤقتاً أو تماماً أو خارج مواعيد العمل الرسمية)
  const isBranchClosedByHours = !isBranchOpenByHours(
    branch.openingTime,
    branch.closingTime,
    branch.isWithinWorkingHours
  );
  const isBranchBusy = useMemo(() => {
    return (
      branch.operationalStatus === 'BUSY' &&
      !!branch.closedUntil &&
      Date.now() < new Date(branch.closedUntil).getTime()
    );
  }, [branch.operationalStatus, branch.closedUntil]);
  const isBranchFullyClosed = branch.operationalStatus === 'CLOSED';
  // عدم الاتصال غير المتوقع: يظهر فقط إذا كان المطعم ضمن أوقات العمل الرسمية وغير مغلق رسمياً
  const isBranchOffline = !isBranchClosedByHours && !isBranchFullyClosed && branch.isOnline !== true;
  const isBranchClosed = branch.isActive === false || isBranchFullyClosed || isBranchBusy || isBranchClosedByHours || isBranchOffline;

  // مواعيد مقترحة للحجز المسبق تتوافق مع ساعات عمل الفرع
  const scheduledTimePresets = useMemo(() => {
    const allPresets = [
      { val: '10:00', label: '10:00 ص' },
      { val: '11:00', label: '11:00 ص' },
      { val: '11:30', label: '11:30 ص' },
      { val: '12:00', label: '12:00 م' },
      { val: '12:30', label: '12:30 م' },
      { val: '13:00', label: '1:00 م' },
      { val: '13:30', label: '1:30 م' },
      { val: '14:00', label: '2:00 م' },
      { val: '14:30', label: '2:30 م' },
      { val: '15:00', label: '3:00 م' },
      { val: '15:30', label: '3:30 م' },
      { val: '16:00', label: '4:00 م' },
      { val: '16:30', label: '4:30 م' },
      { val: '17:00', label: '5:00 م' },
      { val: '17:30', label: '5:30 م' },
      { val: '18:00', label: '6:00 م' },
      { val: '18:30', label: '6:30 م' },
      { val: '19:00', label: '7:00 م' },
      { val: '19:30', label: '7:30 م' },
      { val: '20:00', label: '8:00 م' },
      { val: '20:30', label: '8:30 م' },
      { val: '21:00', label: '9:00 م' },
      { val: '21:30', label: '9:30 م' },
      { val: '22:00', label: '10:00 م' },
      { val: '22:30', label: '10:30 م' },
      { val: '23:00', label: '11:00 م' },
      { val: '23:30', label: '11:30 م' },
    ];

    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const leadMins = typeof branch.scheduledLeadMins === 'number' ? branch.scheduledLeadMins : 20;
    const minAllowedMins = currentMins + leadMins;

    const valid = allPresets.filter((p) => {
      const [h, m] = p.val.split(':').map(Number);
      const slotMins = h * 60 + m;
      // استبعاد الأوقات التي مضت بالفعل لليوم
      if (slotMins < minAllowedMins) return false;
      return checkIsTimeInBranchHours(p.val, branch.openingTime, branch.closingTime);
    });

    return valid;
  }, [branch.openingTime, branch.closingTime, branch.scheduledLeadMins]);

  // هل التوقيت المختار يقع ضمن ساعات عمل المطعم وفي موعد مستقبلي قادم؟
  const isScheduledTimeValid = useMemo(() => {
    if (!isScheduled) return true;
    if (!scheduledTime) return false;
    if (!checkIsTimeInBranchHours(scheduledTime, branch.openingTime, branch.closingTime)) return false;

    // منع اختيار أوقات سابقة لليوم
    const [h, m] = scheduledTime.split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return false;
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const slotMins = h * 60 + m;
    return slotMins >= currentMins + 10;
  }, [isScheduled, scheduledTime, branch.openingTime, branch.closingTime]);

  // ضبط التوقيت المجدول تلقائياً لأول وقت متاح إن كان الوقت الحالي غير صالح
  useEffect(() => {
    if (isScheduled && scheduledTimePresets.length > 0) {
      const isCurrentPresetValid = scheduledTimePresets.some(p => p.val === scheduledTime);
      if (!isCurrentPresetValid) {
        setScheduledTime(scheduledTimePresets[0].val);
      }
    }
  }, [isScheduled, scheduledTimePresets]);

  // إذا كان المطعم خارج مواعيد العمل الحالية، تفعيل وضع الحجز المسبق فقط إذا كان الفرع متصلاً وغير مغلق
  useEffect(() => {
    if (isBranchClosedByHours && !isBranchFullyClosed && !isBranchBusy && !isBranchOffline && branch.isActive !== false) {
      setIsScheduled(true);
    }
  }, [isBranchClosedByHours, isBranchFullyClosed, isBranchBusy, isBranchOffline, branch.isActive]);

  // إذا تم إغلاق الفرع أو انقطع الاتصال، إيقاف وضع الحجز المسبق
  useEffect(() => {
    if ((isBranchFullyClosed || isBranchOffline || branch.isActive === false) && isScheduled) {
      setIsScheduled(false);
    }
  }, [isBranchFullyClosed, isBranchOffline, branch.isActive, isScheduled]);

  // ضبط وقت الحجز المسبق الافتراضي ليكون ضمن ساعات عمل المطعم
  useEffect(() => {
    if (branch.openingTime && branch.closingTime) {
      if (!checkIsTimeInBranchHours(scheduledTime, branch.openingTime, branch.closingTime)) {
        if (scheduledTimePresets.length > 0) {
          setScheduledTime(scheduledTimePresets[0].val);
        } else {
          setScheduledTime(branch.openingTime);
        }
      }
    }
  }, [branch.openingTime, branch.closingTime, scheduledTimePresets]);

  const paymentConfig = branch.paymentConfig;

  const defaultPayment = paymentConfig?.cashEnabled
    ? 'CASH'
    : paymentConfig?.instapayEnabled
    ? 'INSTAPAY'
    : paymentConfig?.vodafoneCashEnabled
    ? 'VODAFONE_CASH'
    : paymentConfig?.cardEnabled
    ? 'CARD'
    : 'CASH';

  const [paymentMethod, setPaymentMethod] = useState<string>(defaultPayment);
  const [addressText, setAddressText] = useState('');
  const [addressTitle, setAddressTitle] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [isWritingNewAddress, setIsWritingNewAddress] = useState(true);

  // حقول العنوان الجديد المقسمة بشكل واضح وسهل للعميل بدون أي تكرار
  const [streetArea, setStreetArea] = useState('');
  const [userEditedStreet, setUserEditedStreet] = useState(false);
  const [buildingNo, setBuildingNo] = useState('');
  const [floorNo, setFloorNo] = useState('');
  const [apartmentNo, setApartmentNo] = useState('');
  const [landmarkNote, setLandmarkNote] = useState('');
  const [selectedLandmarkChips, setSelectedLandmarkChips] = useState<string[]>([]);
  const [saveLabelPreset, setSaveLabelPreset] = useState<string>('المنزل');
  const [customSaveLabel, setCustomSaveLabel] = useState<string>('');
  const [isMapPickerOpen, setIsMapPickerOpen] = useState<boolean>(false);

  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [notes, setNotes] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [deletingAddressId, setDeletingAddressId] = useState<string | null>(null);
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(false);

  const [useWallet, setUseWallet] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number>(user?.walletBalance || 0);
  const [loyaltyPoints, setLoyaltyPoints] = useState<number>(user?.loyaltyPoints || 0);
  const [loyaltyEnabled, setLoyaltyEnabled] = useState<boolean>(false);
  const [pointsRedemptionRate, setPointsRedemptionRate] = useState<number>(1);
  const [pointsPerPound, setPointsPerPound] = useState<number>(0.1);
  const [convertingPoints, setConvertingPoints] = useState(false);

  // حالة الـ GPS المدمج مع العنوان المكتوب
  const [detectingGps, setDetectingGps] = useState(false);
  const [capturedCoords, setCapturedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [detectedPlaceLabel, setDetectedPlaceLabel] = useState<string | null>(null);
  const [gpsStatusMessage, setGpsStatusMessage] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [editingItemNoteIdx, setEditingItemNoteIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // نظام الأقسام القابلة للطي والتوسيع مع التنقل السريع بزر "التالي"
  type CheckoutSectionId = 'CART' | 'DELIVERY' | 'PAYMENT' | 'SUMMARY';
  const [openSections, setOpenSections] = useState<Record<CheckoutSectionId, boolean>>({
    CART: true,
    DELIVERY: false,
    PAYMENT: false,
    SUMMARY: false,
  });
  const cartSectionRef = useRef<HTMLDivElement | null>(null);
  const deliverySectionRef = useRef<HTMLDivElement | null>(null);
  const paymentSectionRef = useRef<HTMLDivElement | null>(null);
  const summarySectionRef = useRef<HTMLDivElement | null>(null);

  // نظام إتمام الطلب على خطوتين مع عد تنازلي لتأكيد الطلب
  const [checkoutStep, setCheckoutStep] = useState<'DETAILS' | 'CONFIRM'>('DETAILS');
  const [countdownSeconds, setCountdownSeconds] = useState<number>(8);
  const countdownTimerRef = useRef<any>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const handleFinalSubmitOrderRef = useRef<() => void>(() => {});

  // تجميع نص العنوان الجديد المقروء من الحقول المقسمة بشكل منظم وواضح للكابتن والفاتورة
  const composedNewAddressDetails = useMemo(() => {
    const parts: string[] = [];
    if (streetArea.trim()) parts.push(streetArea.trim());
    if (buildingNo.trim()) parts.push(`عمارة/مبنى ${buildingNo.trim()}`);
    if (floorNo.trim()) parts.push(`الدور ${floorNo.trim()}`);
    if (apartmentNo.trim()) parts.push(`شقة ${apartmentNo.trim()}`);
    if (landmarkNote.trim()) parts.push(landmarkNote.trim());
    if (selectedLandmarkChips.length > 0) {
      parts.push(selectedLandmarkChips.join(' - '));
    }
    return parts.join(' ، ');
  }, [streetArea, buildingNo, floorNo, apartmentNo, landmarkNote, selectedLandmarkChips]);

  const isUsingSavedAddress = Boolean(
    selectedAddressId &&
      !isWritingNewAddress &&
      savedAddresses.some((a) => a.id === selectedAddressId)
  );

  // مزامنة addressText تلقائياً عند كتابة عنوان جديد
  useEffect(() => {
    if (!isUsingSavedAddress) {
      if (capturedCoords) {
        setAddressText(formatAddressWithCoordinates(composedNewAddressDetails, capturedCoords.lat, capturedCoords.lng));
      } else {
        setAddressText(composedNewAddressDetails);
      }
    }
  }, [isUsingSavedAddress, composedNewAddressDetails, capturedCoords]);

  // فحص نطاق التوصيل الجغرافي للمطعم لموقع العميل الحالي (طلب المستخدم: منع الطلب إذا كان المطعم خارج الزون)
  const isManualZones = branch.deliveryZoneMode === 'MANUAL_ZONES';
  const effectiveClientCoords = capturedCoords || extractCoordinatesFromAddress(addressText) || getStoredClientCoords();
  const deliveryZoneCheck = isBranchInDeliveryZone(branch, effectiveClientCoords);
  const isOutOfDeliveryZone = isManualZones ? false : (orderType === 'DELIVERY' && !!effectiveClientCoords && !deliveryZoneCheck.inZone);

  // دالة التقاط الـ GPS (سواء تلقائياً بالخلفية عند فتح السلة أو يدوياً بالزر)
  const acquireGpsLocation = useCallback(
    (options?: { silent?: boolean; overwriteWrittenText?: boolean }): Promise<{ lat: number; lng: number } | null> => {
      const silent = options?.silent ?? false;
      const overwriteWrittenText = options?.overwriteWrittenText ?? false;

      return new Promise((resolve) => {
        if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
          if (!silent) {
            setError('خاصية تحديد الموقع الجغرافي (GPS) غير مدعومة على هذا المتصفح.');
          }
          resolve(null);
          return;
        }

        setDetectingGps(true);
        if (!silent) setError(null);

        const onGeoSuccess = async (pos: GeolocationPosition) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setCapturedCoords({ lat, lng });

          try {
            const place = await getNearestLocationName(lat, lng);
            setDetectedPlaceLabel(place.title);

            setStreetArea((prevStreet) => {
              if (!prevStreet.trim() || prevStreet === 'موقعي الحالي' || overwriteWrittenText) {
                return place.details && place.details !== 'تم تحديد موقعي عبر الـ GPS'
                  ? place.details
                  : place.title;
              }
              return prevStreet;
            });

            setAddressTitle((prevTitle) => {
              if (!prevTitle.trim() || prevTitle === 'موقعي الحالي' || prevTitle === 'مكان التوصيل' || overwriteWrittenText) {
                return place.title;
              }
              return prevTitle;
            });

            setGpsStatusMessage(`تم تحديد موقعك (${place.title})`);
          } catch (_) {
            setGpsStatusMessage('تم تثبيت إحداثيات موقعك بالـ GPS بنجاح');
          } finally {
            setDetectingGps(false);
            resolve({ lat, lng });
          }
        };

        const onGeoFallback = (initialErr?: GeolocationPositionError) => {
          navigator.geolocation.getCurrentPosition(
            onGeoSuccess,
            (fallbackErr) => {
              setDetectingGps(false);
              const errCode = fallbackErr?.code || initialErr?.code;
              if (!silent) {
                if (errCode === 1) {
                  setError('يرجى السماح بصلاحية الموقع (GPS) أو الضغط على (اختيار من الخريطة) لتحديد موقع التوصيل.');
                } else {
                  setError('تعذر التقاط إشارة الـ GPS حالياً، يمكنك تحديد موقعك بسهولة من زر (اختيار من الخريطة).');
                }
              }
              resolve(null);
            },
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
          );
        };

        navigator.geolocation.getCurrentPosition(onGeoSuccess, onGeoFallback, {
          enableHighAccuracy: true,
          timeout: 7000,
          maximumAge: 15000,
        });
      });
    },
    []
  );

  // تأكيد الموقع المختار يدوياً من الخريطة التفاعلية
  const handleMapLocationConfirm = useCallback(async (result: LocationPickerResult) => {
    const { lat, lng, address } = result;
    setCapturedCoords({ lat, lng });
    setIsMapPickerOpen(false);
    setError(null);

    if (address && address.trim()) {
      const cleanPicked = address.split(',').slice(0, 3).map((s) => s.trim()).join('، ');
      setDetectedPlaceLabel(cleanPicked);
      if (!isUsingSavedAddress) {
        setStreetArea(cleanPicked);
        setUserEditedStreet(false);
      } else {
        setAddressText((prev) => formatAddressWithCoordinates(cleanAddressText(prev), lat, lng));
      }
      setGpsStatusMessage(`تم تحديد الموقع من الخريطة (${cleanPicked})`);
    } else {
      try {
        const place = await getNearestLocationName(lat, lng);
        setDetectedPlaceLabel(place.title);
        if (!isUsingSavedAddress && !userEditedStreet) {
          setStreetArea(
            place.details && place.details !== 'تم تحديد موقعي عبر الـ GPS'
              ? place.details
              : place.title
          );
        } else if (isUsingSavedAddress) {
          setAddressText((prev) => formatAddressWithCoordinates(cleanAddressText(prev), lat, lng));
        }
      } catch (_) {}
    }
  }, [isUsingSavedAddress, userEditedStreet]);

  // التقاط الـ GPS تلقائياً عند فتح نافذة السلة للتوصيل
  useEffect(() => {
    if (orderType === 'DELIVERY' && !capturedCoords) {
      acquireGpsLocation({ silent: true, overwriteWrittenText: false });
    }
  }, [orderType, capturedCoords, acquireGpsLocation]);

  // تحديث بيانات المستخدم وعناوينه ومحفظته تلقائياً عند تسجيل الدخول
  useEffect(() => {
    if (user) {
      if (!customerPhone) setCustomerPhone(user.phone || '');
      if (!customerName) setCustomerName(user.name || '');
      setWalletBalance(user.walletBalance || 0);
      setLoyaltyPoints(user.loyaltyPoints || 0);

      api
        .getAddresses()
        .then((res) => {
          if (Array.isArray(res)) {
            setSavedAddresses(res);
          }
        })
        .catch(() => {});

      api
        .getWallet()
        .then((w) => {
          if (w) {
            setWalletBalance(w.walletBalance ?? 0);
            setLoyaltyPoints(w.loyaltyPoints ?? 0);
            if (w.settings) {
              setLoyaltyEnabled(Boolean(w.settings.enabled));
              if (w.settings.pointsRedemptionRate) {
                setPointsRedemptionRate(Number(w.settings.pointsRedemptionRate) || 1);
              }
              if (w.settings.pointsPerPound) {
                setPointsPerPound(Number(w.settings.pointsPerPound) || 0.1);
              }
            }
          }
        })
        .catch(() => {});
    }

    api
      .getPublicLoyaltySettings()
      .then((s) => {
        if (s) {
          setLoyaltyEnabled(Boolean(s.enabled));
          if (s.pointsPerPound) {
            setPointsPerPound(Number(s.pointsPerPound) || 0.1);
          }
          if (s.pointsRedemptionRate) {
            setPointsRedemptionRate(Number(s.pointsRedemptionRate) || 1);
          }
        }
      })
      .catch(() => {});
  }, [user]);

  // إذا تم التقاط إحداثيات الـ GPS وكان العنوان المحفوظ بدون إحداثيات، نربط الإحداثيات به تلقائياً
  useEffect(() => {
    if (isUsingSavedAddress && capturedCoords && addressText.trim() && !addressText.includes('[GPS:')) {
      setAddressText(formatAddressWithCoordinates(addressText, capturedCoords.lat, capturedCoords.lng));
    }
  }, [isUsingSavedAddress, capturedCoords, addressText]);

  const handleDeleteSavedAddress = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      setDeletingAddressId(id);
      await api.deleteAddress(id);
      const remaining = savedAddresses.filter((a) => a.id !== id);
      setSavedAddresses(remaining);
      if (selectedAddressId === id) {
        setSelectedAddressId(null);
        setIsWritingNewAddress(true);
        if (detectedPlaceLabel && !streetArea.trim()) {
          setStreetArea(detectedPlaceLabel);
        }
      }
    } catch (err: any) {
      setError(err.message || 'فشل حذف العنوان');
    } finally {
      setDeletingAddressId(null);
    }
  };

  const handleQuickConvertPoints = async () => {
    if (loyaltyPoints <= 0) return;
    try {
      setConvertingPoints(true);
      const res = await api.convertPointsToWallet();
      if (res.user) {
        setWalletBalance(res.user.walletBalance);
        setLoyaltyPoints(res.user.loyaltyPoints);
        setUseWallet(true);
        localStorage.setItem('customer_user', JSON.stringify(res.user));
      }
    } catch (e: any) {
      setError(e.message || 'فشل تحويل النقاط');
    } finally {
      setConvertingPoints(false);
    }
  };

  // Custom Delivery Zones (يبدأ دائماً غير محدد ليختار العميل بنفسه من القائمة أو يكتب منطقة مخصصة)
  const hasZones =
    (branch.deliveryType === 'ZONES' || isManualZones) && branch.deliveryZones && branch.deliveryZones.length > 0;
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [isCustomZone, setIsCustomZone] = useState<boolean>(false);
  const [customZoneName, setCustomZoneName] = useState<string>('');
  const [isZoneModalOpen, setIsZoneModalOpen] = useState(false);
  const [zoneSearchQuery, setZoneSearchQuery] = useState('');
  const [autoDetectedZoneName, setAutoDetectedZoneName] = useState<string | null>(null);

  const handleSelectStandardZone = (zoneId: string) => {
    setSelectedZoneId(zoneId);
    setIsCustomZone(false);
    setCustomZoneName('');
    setIsZoneModalOpen(false);
    setZoneSearchQuery('');
    setError(null);
  };

  const handleSelectCustomZone = (zoneNameInput: string) => {
    const clean = zoneNameInput.trim();
    if (!clean) return;
    setSelectedZoneId('');
    setIsCustomZone(true);
    setCustomZoneName(clean);
    setIsZoneModalOpen(false);
    setZoneSearchQuery('');
    setError(null);
  };

  const normalizeZoneCompare = (text: string) =>
    (text || '')
      .toLowerCase()
      .trim()
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ة]/g, 'ه')
      .replace(/[ى]/g, 'ي')
      .replace(/[ًٌٍَُِّْـ]/g, '');

  const handleSelectSavedAddress = (addr: any) => {
    if (!addr) return;
    setIsWritingNewAddress(false);
    setSelectedAddressId(addr.id);
    setAddressTitle(addr.title || '');
    const cleanedDetails = stripZoneFromAddress(addr.details);
    const savedCoords = extractCoordinatesFromAddress(cleanedDetails);
    if (savedCoords) {
      setCapturedCoords(savedCoords);
      setAddressText(cleanedDetails);
    } else if (capturedCoords) {
      setAddressText(
        formatAddressWithCoordinates(
          cleanedDetails,
          capturedCoords.lat,
          capturedCoords.lng
        )
      );
    } else {
      setAddressText(cleanedDetails);
      acquireGpsLocation({ silent: true, overwriteWrittenText: false });
    }

    const savedZone = extractZoneFromAddress(addr.details);
    if (savedZone && hasZones && Array.isArray(branch.deliveryZones)) {
      const targetNormalized = normalizeZoneCompare(savedZone.zoneName);
      const matchedZone = branch.deliveryZones.find((z: any) => {
        const zClean = normalizeZoneCompare(cleanZoneName(z.name));
        return zClean === targetNormalized;
      });
      if (matchedZone) {
        handleSelectStandardZone(matchedZone.id);
      } else {
        handleSelectCustomZone(savedZone.zoneName);
      }
    }
  };

  // تصفية مناطق التوصيل لحظياً مع تطبيع الحروف العربية
  const filteredDeliveryZones = useMemo(() => {
    if (!branch.deliveryZones || !Array.isArray(branch.deliveryZones)) return [];
    if (!zoneSearchQuery.trim()) return branch.deliveryZones;

    const normalizeArabic = (text: string) => {
      return (text || '')
        .toLowerCase()
        .trim()
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/[ة]/g, 'ه')
        .replace(/[ى]/g, 'ي')
        .replace(/[ًٌٍَُِّْـ]/g, '');
    };

    const q = normalizeArabic(zoneSearchQuery);
    return branch.deliveryZones.filter((zone: any) => {
      const geo = extractZoneGeo(zone.name);
      const clean = normalizeArabic(geo.cleanName);
      const feeStr = String(zone.fee ?? '');
      return clean.includes(q) || feeStr.includes(q);
    });
  }, [branch.deliveryZones, zoneSearchQuery]);

  const selectedZone = useMemo(() => {
    if (!hasZones || isCustomZone || !selectedZoneId) return null;
    return branch.deliveryZones.find((z: any) => z.id === selectedZoneId) || null;
  }, [hasZones, isCustomZone, branch.deliveryZones, selectedZoneId]);

  const hasCustomZoneEntered = Boolean(isCustomZone && customZoneName.trim().length >= 2);
  const isZoneSelectionMissing =
    orderType === 'DELIVERY' && hasZones && !selectedZone && !hasCustomZoneEntered;

  // اقتراح المنطقة الأقرب كملاحظة إرشادية فقط بدون تحديدها تلقائياً حتى يفتح العميل القائمة ويختار بنفسه
  useEffect(() => {
    if (!hasZones || isManualZones || !capturedCoords || !branch.deliveryZones?.length) {
      setAutoDetectedZoneName(null);
      return;
    }

    let bestZoneId: string | null = null;
    let minDistance = Infinity;

    for (const zone of branch.deliveryZones) {
      const geo = extractZoneGeo(zone.name);
      if (typeof geo.lat === 'number' && typeof geo.lng === 'number') {
        const coverage = isCustomerWithinZoneGeo(capturedCoords.lat, capturedCoords.lng, geo);
        if (coverage.isCovered && coverage.distanceMeters < minDistance) {
          minDistance = coverage.distanceMeters;
          bestZoneId = zone.id;
        }
      } else if (detectedPlaceLabel && geo.cleanName) {
        if (detectedPlaceLabel.includes(geo.cleanName) || geo.cleanName.includes(detectedPlaceLabel)) {
          if (!bestZoneId) bestZoneId = zone.id;
        }
      }
    }

    if (bestZoneId) {
      const targetZone = branch.deliveryZones.find((z: any) => z.id === bestZoneId);
      setAutoDetectedZoneName(targetZone ? cleanZoneName(targetZone.name) : null);
    } else {
      setAutoDetectedZoneName(null);
    }
  }, [hasZones, isManualZones, capturedCoords, detectedPlaceLabel, branch.deliveryZones]);

  // Promo Code
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discount: number;
    discountType: string;
    value: number;
    minOrder?: number;
    isAutoApplied?: boolean;
    isPersonal?: boolean;
  } | null>(null);
  const [dismissedAutoPromo, setDismissedAutoPromo] = useState(false);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Payment Proof (Vodafone Cash / InstaPay)
  const [paymentSenderPhone, setPaymentSenderPhone] = useState('');
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);

  const subtotal = cart.reduce((sum, item) => sum + item.totalPrice, 0);

  // حساب حالة التوصيل المجاني (Free Delivery)
  const hasDealsInCart = useMemo(() => {
    return cart.some(
      (item) => Boolean(item.isDeal || item.flashDeal || /عروض|عرض/i.test(item.categoryName || ''))
    );
  }, [cart]);

  const freeDeliveryTimeActive = useMemo(() => {
    if (!branch?.freeDeliveryEnabled) return false;
    return checkIsFreeDeliveryValid(
      branch.freeDeliveryDays,
      branch.freeDeliveryStartTime,
      branch.freeDeliveryEndTime,
      scheduledTime,
      isScheduled
    );
  }, [branch?.freeDeliveryEnabled, branch?.freeDeliveryDays, branch?.freeDeliveryStartTime, branch?.freeDeliveryEndTime, scheduledTime, isScheduled]);

  const freeDeliveryThreshold = typeof branch?.freeDeliveryMinAmount === 'number' && branch.freeDeliveryMinAmount > 0
    ? branch.freeDeliveryMinAmount
    : 0;

  const dealsConditionMet = branch?.freeDeliveryIncludesDeals !== false || !hasDealsInCart;
  const isEligibleForFreeDelivery = freeDeliveryTimeActive && dealsConditionMet && subtotal >= freeDeliveryThreshold;
  const remainingForFreeDelivery = Math.max(0, freeDeliveryThreshold - subtotal);
  const isFreeDeliveryApplied = orderType === 'DELIVERY' && !hasCustomZoneEntered && isEligibleForFreeDelivery;

  // Calculate dynamic delivery fee
  let baseDeliveryFee = 0;
  let deliveryZoneName = '';
  if (orderType === 'DELIVERY') {
    if (hasZones) {
      if (hasCustomZoneEntered) {
        baseDeliveryFee = 0;
        deliveryZoneName = customZoneName.trim();
      } else {
        baseDeliveryFee = selectedZone ? selectedZone.fee : 0;
        deliveryZoneName = selectedZone ? cleanZoneName(selectedZone.name) : '';
      }
    } else {
      baseDeliveryFee = branch.deliveryFee || 0;
    }
  }

  const deliveryFee = isFreeDeliveryApplied ? 0 : baseDeliveryFee;

  // حساب قيمة الخصم ديناميكياً عند تغير الأصناف أو الكميات في السلة
  const discount = useMemo(() => {
    if (!appliedPromo) return 0;
    if (appliedPromo.minOrder && subtotal < appliedPromo.minOrder) return 0;
    if (appliedPromo.discountType === 'PERCENT' || appliedPromo.discountType === 'PERCENTAGE') {
      return Math.round((subtotal * appliedPromo.value) / 100);
    }
    return Math.min(subtotal, appliedPromo.value);
  }, [appliedPromo, subtotal]);

  // إذا انخفض المجموع الفرعي عن الحد الأدنى للكوبون المطبق، يتم إلغاؤه تلقائياً حتى يعود المجموع للحد المطلوب
  useEffect(() => {
    if (appliedPromo && appliedPromo.minOrder && subtotal > 0 && subtotal < appliedPromo.minOrder) {
      setAppliedPromo(null);
    }
  }, [appliedPromo, subtotal]);

  const preWalletTotal = Math.max(0, subtotal + deliveryFee - discount);
  const walletDiscount =
    useWallet && walletBalance > 0 ? Math.min(preWalletTotal, walletBalance) : 0;
  const total = Math.max(0, preWalletTotal - walletDiscount);
  const isBranchCashback = Boolean(branch?.cashbackEnabled && (branch?.cashbackPercentage ?? 0) > 0);
  const isPointsFeatureEnabled = Boolean(loyaltyEnabled) && isBranchCashback;
  const branchCashbackPct = Number(branch?.cashbackPercentage || 0);
  const pointsToEarn = isPointsFeatureEnabled
    ? Math.floor(subtotal * (branchCashbackPct / 100))
    : 0;

  const isPhoneValid = /^01[0125][0-9]{8}$/.test(customerPhone.trim());
  const cleanEgyptianPhoneInput = (val: string) => {
    let cleaned = val.replace(/\D/g, '');
    if (cleaned.startsWith('0020')) cleaned = cleaned.slice(4);
    else if (cleaned.startsWith('20') && cleaned.length > 11) cleaned = cleaned.slice(2);
    return cleaned.slice(0, 11);
  };
  const isSenderPhoneValid = /^01[0125][0-9]{8}$/.test(paymentSenderPhone.trim());
  const currentAddressCoords = extractCoordinatesFromAddress(addressText) || capturedCoords;
  const cleanWrittenDetails = cleanAddressText(addressText);

  const handleCopyText = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(label);
    setTimeout(() => {
      setCopiedField((prev) => (prev === label ? null : prev));
    }, 2500);
  };

  const handleRemoveItem = (index: number) => {
    const updated = cart.filter((_, idx) => idx !== index);
    onUpdateCart(updated);
    if (updated.length === 0) {
      onClose();
    }
  };

  const handleUpdateQuantity = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }
    const updated = [...cart];
    const item = updated[index];
    const targetItemId = item.menuItemId || item.id;
    const maxStock = typeof item.stockQuantity === 'number' ? item.stockQuantity : null;
    if (maxStock !== null && newQty > item.quantity) {
      const otherQty = updated.reduce(
        (sum, ci, i) =>
          i !== index && (ci.menuItemId || ci.id) === targetItemId
            ? sum + Math.max(1, Number(ci.quantity) || 1)
            : sum,
        0
      );
      if (otherQty + newQty > maxStock) {
        alert(`الكمية المتاحة من "${item.itemName || item.name || 'هذا الصنف'}" هي ${maxStock} فقط`);
        return;
      }
    }
    const unit = item.unitPrice || item.totalPrice / item.quantity;
    updated[index] = {
      ...item,
      quantity: newQty,
      totalPrice: unit * newQty,
    };
    onUpdateCart(updated);
  };

  const handleUpdateItemNote = (index: number, noteText: string) => {
    const updated = [...cart];
    updated[index] = {
      ...updated[index],
      notes: noteText,
    };
    onUpdateCart(updated);
  };

  // Validate and Apply Promo Code
  const handleApplyPromoCode = async () => {
    const cleanInput = sanitizePromoCodeValue(promoCodeInput);
    if (!cleanInput) {
      setPromoCodeInput('');
      return;
    }
    setPromoError(null);
    try {
      setPromoLoading(true);
      const res = await api.validatePromoCode(
        cleanInput,
        subtotal,
        branch?.id
      );
      if (res.valid || res.success) {
        setAppliedPromo({
          code: res.code,
          discount: res.discount,
          discountType: res.discountType,
          value: res.value,
          minOrder: res.minOrder || 0,
          isAutoApplied: false,
          isPersonal: Boolean(res.isPersonal),
        });
        setPromoCodeInput('');
        setPromoError(null);
      } else {
        setPromoError(res.error || 'كوبون الخصم غير صالح أو منتهي');
      }
    } catch (err: any) {
      setPromoError(err.message || 'كوبون الخصم غير صحيح أو منتهي');
    } finally {
      setPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    setDismissedAutoPromo(true);
    setAppliedPromo(null);
    setPromoCodeInput('');
    setPromoError(null);
    localStorage.removeItem('unifood_auto_promo');
  };

  // تنظيف أي قيمة غير صالحة مثل "null" من localStorage فوراً، وتطبيق الكوبون المنسوخ أو الكوبون الافتراضي التلقائي (Auto-Apply)
  useEffect(() => {
    let isCancelled = false;

    const rawStored = localStorage.getItem('unifood_auto_promo');
    const cleanStored = sanitizePromoCodeValue(rawStored);
    if (rawStored !== null && !cleanStored) {
      localStorage.removeItem('unifood_auto_promo');
    }

    if (subtotal <= 0) return;

    const runAutoPromoFlow = async () => {
      // 1. إذا قام العميل بنسخ كوبون من شاشة العروض، نجرب تطبيقه أولاً دون ترك كلمة null أو كود خاطئ في الحقل
      if (cleanStored && !appliedPromo) {
        localStorage.removeItem('unifood_auto_promo');
        try {
          const res = await api.validatePromoCode(cleanStored, subtotal, branch?.id);
          if (!isCancelled && (res.valid || res.success)) {
            setAppliedPromo({
              code: res.code,
              discount: res.discount,
              discountType: res.discountType,
              value: res.value,
              minOrder: res.minOrder || 0,
              isAutoApplied: false,
              isPersonal: Boolean(res.isPersonal),
            });
            setPromoCodeInput('');
            setPromoError(null);
            return;
          }
        } catch {
          // في حال لم يكن الكوبون المنسوخ صالحاً لهذا الفرع أو مستخدماً من قبل، نترك الحقل فارغاً ونفحص الكوبون التلقائي
          if (!isCancelled) {
            setPromoCodeInput('');
          }
        }
      }

      // 2. فحص الكوبون الافتراضي التلقائي (Auto-Apply) مع مراعاة عدم تجاوز العدد المحدد أو الاستخدام لمرة واحدة للعميل
      if (dismissedAutoPromo) return;
      if (appliedPromo && !appliedPromo.isAutoApplied) return;

      try {
        const res = await api.getAutoEligiblePromo(branch?.id, subtotal);
        if (isCancelled) return;

        if (res?.promo && sanitizePromoCodeValue(res.promo.code)) {
          setAppliedPromo((prev) => {
            if (prev && !prev.isAutoApplied) return prev;
            return {
              code: res.promo.code,
              discount: res.promo.discount,
              discountType: res.promo.discountType,
              value: res.promo.value,
              minOrder: res.promo.minOrder || 0,
              isAutoApplied: true,
              isPersonal: Boolean(res.promo.isPersonal),
            };
          });
          setPromoError(null);
        } else if (appliedPromo?.isAutoApplied) {
          // إذا سجل العميل دخوله واتضح أنه استخدم هذا الكوبون التلقائي مسبقاً، نزيله فوراً
          setAppliedPromo(null);
        }
      } catch {
        // تجاهل الخطأ بصمت ليبقى حقل الكوبون نظيفاً وفارغاً
      }
    };

    runAutoPromoFlow();

    return () => {
      isCancelled = true;
    };
  }, [subtotal, branch?.id, user?.id, dismissedAutoPromo]);

  // Upload Payment Proof Screenshot
  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingProof(true);
      const res = await api.uploadImage(file);
      const proofUrl = res.fileUrl || res.url;
      if (proofUrl) {
        setPaymentProofUrl(proofUrl);
      }
    } catch (err: any) {
      setError(err.message || 'فشل رفع لقطة شاشة التحويل');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleToggleAddressChip = (chip: string) => {
    setSelectedLandmarkChips((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
    );
  };

  const paymentProofMode: 'BEFORE_ORDER' | 'AFTER_ORDER' | 'WITH_DRIVER' =
    paymentConfig?.paymentProofMode === 'AFTER_ORDER' ||
    paymentConfig?.paymentProofMode === 'WITH_DRIVER' ||
    paymentConfig?.paymentProofMode === 'BEFORE_ORDER'
      ? paymentConfig.paymentProofMode
      : paymentConfig?.requirePaymentProof === false
      ? 'WITH_DRIVER'
      : 'BEFORE_ORDER';

  const toggleSection = (id: CheckoutSectionId) => {
    setOpenSections((prev: Record<CheckoutSectionId, boolean>) => {
      const willOpen = !prev[id];
      return {
        CART: willOpen && id === 'CART',
        DELIVERY: willOpen && id === 'DELIVERY',
        PAYMENT: willOpen && id === 'PAYMENT',
        SUMMARY: willOpen && id === 'SUMMARY',
      };
    });
  };

  const openOnlySection = (id: CheckoutSectionId) => {
    setOpenSections({
      CART: id === 'CART',
      DELIVERY: id === 'DELIVERY',
      PAYMENT: id === 'PAYMENT',
      SUMMARY: id === 'SUMMARY',
    });
    const refMap: Record<CheckoutSectionId, React.RefObject<HTMLDivElement | null>> = {
      CART: cartSectionRef,
      DELIVERY: deliverySectionRef,
      PAYMENT: paymentSectionRef,
      SUMMARY: summarySectionRef,
    };
    requestAnimationFrame(() => {
      refMap[id]?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleNextFromSection = (id: CheckoutSectionId) => {
    setError(null);
    if (id === 'CART') {
      if (cart.length === 0) return;
      openOnlySection('DELIVERY');
      return;
    }

    if (id === 'DELIVERY') {
      if (orderType === 'DELIVERY') {
        if (isZoneSelectionMissing) {
          setError('يرجى اختيار منطقة التوصيل أولاً من القائمة المتاحة');
          setIsZoneModalOpen(true);
          return;
        }
        const rawAddr = isUsingSavedAddress ? addressText : composedNewAddressDetails;
        if (!cleanAddressText(rawAddr).trim()) {
          setError('يرجى كتابة عنوان التوصيل أو اختيار عنوان محفوظ');
          return;
        }
      }
      if (isScheduled && !isScheduledTimeValid) {
        setError(
          `المطعم غير متاح في وقت الحجز المختار (${scheduledTime}). يرجى اختيار موعد آخر ضمن ساعات العمل.`
        );
        return;
      }
      openOnlySection('PAYMENT');
      return;
    }

    if (id === 'PAYMENT') {
      const requirePaymentProof = paymentProofMode === 'BEFORE_ORDER';
      if (requirePaymentProof && (paymentMethod === 'VODAFONE_CASH' || paymentMethod === 'INSTAPAY') && total > 0) {
        if (paymentMethod === 'VODAFONE_CASH') {
          const cleanSender = paymentSenderPhone.trim();
          if (!cleanSender || !/^01[0125][0-9]{8}$/.test(cleanSender)) {
            setError('يرجى إدخال رقم محفظة فودافون كاش صحيح مكون من 11 رقماً.');
            return;
          }
          if (!paymentProofUrl.trim()) {
            setError('يرجى رفع صورة إيصال التحويل (Screenshot) لتأكيد دفع المحفظة.');
            return;
          }
        } else if (paymentMethod === 'INSTAPAY') {
          if (!paymentSenderPhone.trim()) {
            setError('يرجى كتابة اسم حسابك أو رقمك على إنستاباي الذي قمت بالتحويل منه.');
            return;
          }
          if (!paymentProofUrl.trim()) {
            setError('يرجى رفع صورة إيصال التحويل (Screenshot) لتأكيد دفع إنستاباي.');
            return;
          }
        }
      }
      openOnlySection('SUMMARY');
    }
  };

  // 1. التحقق المسبق ونقل العميل إلى صفحة مراجعة وتأكيد الطلب
  const handleProceedToConfirmation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    if (!user) {
      onRequireAuth();
      return;
    }

    const finalPhone = (user.phone || customerPhone || '').trim();
    if (!/^01[0125][0-9]{8}$/.test(finalPhone)) {
      setError(
        'يرجى التأكد من تسجيل رقم هاتف مصري صحيح (11 رقماً) في حسابك لإتمام الطلب'
      );
      return;
    }

    if (orderType === 'DELIVERY' && isZoneSelectionMissing) {
      setError('يرجى اختيار منطقة التوصيل من القائمة أولاً');
      openOnlySection('DELIVERY');
      setIsZoneModalOpen(true);
      return;
    }

    let finalDeliveryAddress = isUsingSavedAddress
      ? addressText.trim()
      : composedNewAddressDetails.trim();

    if (orderType === 'DELIVERY') {
      if (!cleanAddressText(finalDeliveryAddress).trim()) {
        setError('يرجى كتابة اسم الشارع أو المنطقة أو رقم المبنى لسهولة وصول الكابتن إليك.');
        openOnlySection('DELIVERY');
        return;
      }

      // التأكد من أخذ موقع العميل بالـ GPS أو الخريطة حتى لو أدخل عنواناً مكتوباً يدوياً
      let coords = extractCoordinatesFromAddress(addressText) || capturedCoords;
      if (!coords) {
        coords = await acquireGpsLocation({ silent: false, overwriteWrittenText: false });
      }

      if (!coords) {
        setError(
          'يرجى تحديد موقعك على الخريطة أو تفعيل الـ GPS لتوجيه الكابتن بدقة (يمكنك الضغط على زر اختيار من الخريطة).'
        );
        openOnlySection('DELIVERY');
        return;
      }

      // التحقق من نطاق التوصيل الجغرافي للمطعم
      const zoneCheck = isBranchInDeliveryZone(branch, coords);
      if (!zoneCheck.inZone) {
        setError(
          `عذراً، موقع التوصيل يقع خارج نطاق التوصيل المحدد لهذا المطعم (${zoneCheck.distKm.toFixed(1)} كم • الحد الأقصى للنطاق: ${zoneCheck.radiusKm} كم). لا يمكن إتمام طلب التوصيل.`
        );
        openOnlySection('DELIVERY');
        return;
      }

      if (isUsingSavedAddress) {
        const savedObj = savedAddresses.find((a) => a.id === selectedAddressId);
        const writtenPart = cleanAddressText(addressText) || savedObj?.title || 'موقعي الحالي';
        const titlePrefix =
          savedObj?.title && !writtenPart.includes(savedObj.title)
            ? `${savedObj.title} - ${writtenPart}`
            : writtenPart;
        finalDeliveryAddress = formatAddressWithCoordinates(titlePrefix, coords.lat, coords.lng);
      } else {
        const cleanComposed = composedNewAddressDetails.trim() || detectedPlaceLabel || 'موقعي الحالي';
        finalDeliveryAddress = formatAddressWithCoordinates(cleanComposed, coords.lat, coords.lng);
      }
      setAddressText(finalDeliveryAddress);
    }

    const requirePaymentProof = paymentProofMode === 'BEFORE_ORDER';

    if (requirePaymentProof && (paymentMethod === 'VODAFONE_CASH' || paymentMethod === 'INSTAPAY') && total > 0) {
      if (paymentMethod === 'VODAFONE_CASH') {
        const cleanSender = paymentSenderPhone.trim();
        if (!cleanSender) {
          setError('يرجى إدخال رقم محفظة فودافون كاش التي قمت بالتحويل منها.');
          openOnlySection('PAYMENT');
          return;
        }
        if (!/^01[0125][0-9]{8}$/.test(cleanSender)) {
          setError('يرجى إدخال رقم محفظة مصري صحيح مكون من 11 رقماً ويبدأ بـ (010, 011, 012, 015).');
          openOnlySection('PAYMENT');
          return;
        }
        if (!paymentProofUrl.trim()) {
          setError('يرجى رفع صورة إيصال التحويل (Screenshot) لتأكيد دفع المحفظة.');
          openOnlySection('PAYMENT');
          return;
        }
      } else if (paymentMethod === 'INSTAPAY') {
        if (!paymentSenderPhone.trim()) {
          setError('يرجى كتابة اسم حسابك أو رقمك على إنستاباي الذي قمت بالتحويل منه.');
          openOnlySection('PAYMENT');
          return;
        }
        if (!paymentProofUrl.trim()) {
          setError('يرجى رفع صورة إيصال التحويل (Screenshot) لتأكيد دفع إنستاباي.');
          openOnlySection('PAYMENT');
          return;
        }
      }
    } else if (!requirePaymentProof && paymentMethod === 'VODAFONE_CASH' && paymentSenderPhone.trim()) {
      if (!/^01[0125][0-9]{8}$/.test(paymentSenderPhone.trim())) {
        setError('رقم المحفظة الذي أدخلته غير صحيح. يرجى إدخال 11 رقماً يبدأ بـ (010, 011, 012, 015) أو مسح الحقل.');
        openOnlySection('PAYMENT');
        return;
      }
    }

    if (isBranchFullyClosed) {
      setError('عذراً، هذا المطعم مغلق حالياً ولا يستقبل أي طلبات فورية أو حجز مسبق.');
      return;
    }

    if (isBranchClosedByHours) {
      setError(`عذراً، المطعم مغلق حالياً لانتهاء مواعيد العمل الرسمية (${branch.openingTime || '08:00'} - ${branch.closingTime || '22:00'}). غير متاح طلب أوردرات طالما الفرع مغلق.`);
      return;
    }

    if (isBranchBusy) {
      const remainingMinutes = Math.ceil(
        (new Date(branch.closedUntil).getTime() - Date.now()) / (60 * 1000)
      );
      setError(
        `عذراً، المطعم مغلق مؤقتاً لضغط الطلبات أو التجهيز (${remainingMinutes} دقيقة متبقية).`
      );
      return;
    }

    if (isBranchOffline) {
      setError(`عذراً، سيستم استقبال الطلبات في مطعم "${branch.name}" غير متصل حالياً (انقطاع في الإنترنت أو التطبيق غير مفتوح). لا يمكن إرسال الطلب حتى يعود اتصال المطعم.`);
      return;
    }

    if (isScheduled) {
      if (!isScheduledTimeValid) {
        setError(
          `المطعم غير متاح في وقت الحجز المختار (${scheduledTime}). مواعيد العمل الرسمية: من ${branch.openingTime || '08:00'} إلى ${branch.closingTime || '22:00'}. يرجى اختيار موعد آخر ضمن ساعات العمل.`
        );
        return;
      }
    } else {
      if (isBranchClosedByHours) {
        setError(
          `عذراً، المطعم مغلق حالياً خارج مواعيد العمل الرسمية (${branch.openingTime || '08:00'} - ${branch.closingTime || '22:00'}). يمكنك اختيار "حجز لوقت لاحق" لطلب وجبتك مسبقاً.`
        );
        return;
      }
    }

    if (orderType === 'DELIVERY' && isZoneSelectionMissing) {
      setError('يرجى اختيار منطقة التوصيل من القائمة أولاً');
      setIsZoneModalOpen(true);
      return;
    }

    // الانتقال للخطوة الثانية (صفحة مراجعة وتأكيد الطلب)
    setCheckoutStep('CONFIRM');
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // 2. التنفيذ الفعلي لإرسال الطلب وحفظه في السيرفر
  const handleFinalSubmitOrder = async () => {
    if (loading) return;

    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }

    const finalPhone = (user?.phone || customerPhone || '').trim();
    let finalDeliveryAddress = stripZoneFromAddress(
      isUsingSavedAddress ? addressText.trim() : composedNewAddressDetails.trim()
    );

    if (orderType === 'DELIVERY') {
      const coords = extractCoordinatesFromAddress(addressText) || capturedCoords;
      if (coords) {
        if (isUsingSavedAddress) {
          const savedObj = savedAddresses.find((a) => a.id === selectedAddressId);
          const writtenPart = cleanAddressText(addressText) || savedObj?.title || 'موقعي الحالي';
          const titlePrefix =
            savedObj?.title && !writtenPart.includes(savedObj.title)
              ? `${savedObj.title} - ${writtenPart}`
              : writtenPart;
          finalDeliveryAddress = formatAddressWithCoordinates(titlePrefix, coords.lat, coords.lng);
        } else {
          const cleanComposed = composedNewAddressDetails.trim() || detectedPlaceLabel || 'موقعي الحالي';
          finalDeliveryAddress = formatAddressWithCoordinates(cleanComposed, coords.lat, coords.lng);
        }
      }
      finalDeliveryAddress = stripZoneFromAddress(finalDeliveryAddress);
    }

    try {
      setLoading(true);
      requestPushPermission().catch(() => {});

      const res = await api.createOrder({
        branchId: branch.id,
        orderType,
        paymentMethod,
        addressText: orderType === 'DELIVERY' ? finalDeliveryAddress : 'استلام من الفرع',
        customerPhone: finalPhone,
        customerName: (user?.name || customerName || 'عميل').trim(),
        notes: notes.trim() || undefined,
        deliveryZoneName:
          orderType === 'DELIVERY'
            ? hasZones
              ? deliveryZoneName || undefined
              : deliveryZoneName ||
                (!isUsingSavedAddress ? streetArea.trim() : addressTitle.trim()) ||
                detectedPlaceLabel ||
                undefined
            : undefined,
        isCustomDeliveryZone: orderType === 'DELIVERY' && hasCustomZoneEntered,
        deliveryFee: orderType === 'DELIVERY' ? deliveryFee : 0,
        paymentSenderPhone: paymentSenderPhone.trim() || undefined,
        paymentProofUrl: paymentProofUrl.trim() || undefined,
        promoCode: appliedPromo ? appliedPromo.code : undefined,
        discount: appliedPromo ? discount : undefined,
        useWallet,
        isScheduled,
        scheduledFor:
          isScheduled && scheduledTime
            ? (() => {
                const [hours, minutes] = scheduledTime.split(':').map(Number);
                const d = new Date();
                d.setHours(hours, minutes, 0, 0);
                if (d.getTime() < Date.now()) {
                  d.setDate(d.getDate() + 1);
                }
                return d.toISOString();
              })()
            : undefined,
        groupCartDetails: groupCartDetails
          ? typeof groupCartDetails === 'object'
            ? JSON.stringify(groupCartDetails)
            : String(groupCartDetails)
          : undefined,
        items: cart.map((item) => ({
          menuItemId: item.menuItemId,
          sizeName: item.sizeName,
          sizePrice: item.sizePrice,
          quantity: item.quantity,
          selectedModifiers: item.selectedModifiers,
          notes: item.notes,
        })),
      });

      if (res.user) {
        localStorage.setItem('customer_user', JSON.stringify(res.user));
      }

      if (saveAddressToProfile && !isUsingSavedAddress && orderType === 'DELIVERY' && finalDeliveryAddress && user) {
        const chosenPresetLabel =
          saveLabelPreset === 'أخرى'
            ? customSaveLabel.trim() || streetArea.trim().slice(0, 25) || detectedPlaceLabel || 'عنواني'
            : saveLabelPreset;
        const detailsToSave = deliveryZoneName
          ? formatAddressWithZone(finalDeliveryAddress, deliveryZoneName, hasCustomZoneEntered)
          : finalDeliveryAddress;
        api.addAddress(chosenPresetLabel, detailsToSave, savedAddresses.length === 0).catch(() => {});
      }

      onOrderSuccess(res.order);
      onUpdateCart([]);
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل إرسال الطلب');
      // إرجاع العميل لشاشة التفاصيل في حال وجود خطأ ليتمكن من تصحيحه
      setCheckoutStep('DETAILS');
    } finally {
      setLoading(false);
    }
  };

  // ربط الدالة بالمرجع لضمان استخدام أحدث القيم داخل الـ timer
  useEffect(() => {
    handleFinalSubmitOrderRef.current = handleFinalSubmitOrder;
  });

  // إدارة العد التنازلي التلقائي لـ 8 ثواني عند الوصول لشاشة المراجعة
  useEffect(() => {
    if (checkoutStep === 'CONFIRM') {
      setCountdownSeconds(8);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);

      countdownTimerRef.current = setInterval(() => {
        setCountdownSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
            handleFinalSubmitOrderRef.current();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
    }

    return () => {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
    };
  }, [checkoutStep]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-50 w-full h-full min-h-[100dvh] max-h-[100dvh] overflow-hidden"
      dir="rtl"
    >
      {/* إشعار الخطأ العائم في أعلى الشاشة */}
      {error && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[120] w-[92%] max-w-md bg-rose-600 text-white p-3.5 rounded-2xl shadow-2xl border border-rose-400 flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5 text-xs font-black leading-relaxed">
            <AlertCircle className="w-5 h-5 shrink-0 text-white" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="p-1 rounded-lg hover:bg-rose-700 text-white/90 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="w-full h-full flex-1 flex flex-col overflow-hidden max-w-2xl mx-auto bg-slate-50 sm:border-x sm:border-slate-200/90 shadow-sm relative">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-white shrink-0 shadow-xs z-10">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={checkoutStep === 'CONFIRM' ? () => {
                if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
                setCheckoutStep('DETAILS');
              } : onClose}
              className="p-2 -mr-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shrink-0 flex items-center justify-center cursor-pointer active:scale-95"
              title={checkoutStep === 'CONFIRM' ? "تعديل بيانات الطلب" : "رجوع للمنيو"}
            >
              <ArrowRight className="w-5 h-5" />
            </button>
            <div className="w-9 h-9 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-slate-900 text-sm sm:text-base truncate">
                {checkoutStep === 'CONFIRM' ? 'مراجعة وتأكيد الطلب النهائي' : `إتمام الطلب - ${branch.name}`}
              </h3>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span>{cart.reduce((acc, i) => acc + i.quantity, 0)} أصناف في السلة</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
              onClose();
            }}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors shrink-0 cursor-pointer"
            title="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div ref={scrollContainerRef} className="p-4 sm:p-5 overflow-y-auto modal-scroll flex-1 space-y-3 pb-3 sm:pb-4">
          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="flex-1">{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-rose-400 hover:text-rose-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {checkoutStep === 'DETAILS' ? (
            <>
              {/* 1. سلة المشتريات والأصناف */}
              <CheckoutAccordionSection
                sectionRef={cartSectionRef}
                stepNumber={1}
                title="أصناف السلة"
                summary={`${cart.reduce((acc: number, i: any) => acc + (Number(i.quantity) || 1), 0)} أصناف • ${subtotal} ج.م`}
                isOpen={openSections.CART}
                isCompleted={cart.length > 0 && !openSections.CART}
                onToggle={() => toggleSection('CART')}
                nextLabel="التالي: الاستلام والعنوان"
                onNext={() => handleNextFromSection('CART')}
              >
                <CheckoutCartItemsSection
                  cart={cart}
                  subtotal={subtotal}
                  editingItemNoteIdx={editingItemNoteIdx}
                  setEditingItemNoteIdx={setEditingItemNoteIdx}
                  handleUpdateQuantity={handleUpdateQuantity}
                  handleRemoveItem={handleRemoveItem}
                  handleUpdateItemNote={handleUpdateItemNote}
                  onAddMoreItems={onClose}
                />
              </CheckoutAccordionSection>

              {/* 2. طريقة الاستلام والعنوان والمنطقة */}
              <CheckoutAccordionSection
                sectionRef={deliverySectionRef}
                stepNumber={2}
                title="الاستلام والعنوان"
                summary={
                  orderType === 'PICKUP'
                    ? `استلام من الفرع${isScheduled && scheduledTime ? ` (${scheduledTime})` : ''}`
                    : isZoneSelectionMissing
                    ? 'يرجى اختيار منطقة التوصيل *'
                    : deliveryZoneName
                    ? `توصيل • ${deliveryZoneName}`
                    : cleanAddressText(isUsingSavedAddress ? addressText : composedNewAddressDetails).trim() ||
                      'يرجى تحديد عنوان التوصيل *'
                }
                isOpen={openSections.DELIVERY}
                hasWarning={
                  orderType === 'DELIVERY' &&
                  (isZoneSelectionMissing ||
                    !cleanAddressText(isUsingSavedAddress ? addressText : composedNewAddressDetails).trim())
                }
                isCompleted={
                  orderType === 'PICKUP' ||
                  (!isZoneSelectionMissing &&
                    Boolean(cleanAddressText(isUsingSavedAddress ? addressText : composedNewAddressDetails).trim()))
                }
                onToggle={() => toggleSection('DELIVERY')}
                nextLabel="التالي: الدفع والملاحظات"
                onNext={() => handleNextFromSection('DELIVERY')}
              >
                <CheckoutDeliveryAndAddressSection
                  cart={cart}
                  branch={branch}
                  onClose={onClose}
                  orderType={orderType}
                  setOrderType={setOrderType}
                  isScheduled={isScheduled}
                  setIsScheduled={setIsScheduled}
                  scheduledTime={scheduledTime}
                  setScheduledTime={setScheduledTime}
                  isBranchClosedByHours={isBranchClosedByHours}
                  isBranchFullyClosed={isBranchFullyClosed}
                  isBranchOffline={isBranchOffline}
                  isBranchClosed={isBranchClosed}
                  scheduledTimePresets={scheduledTimePresets}
                  isScheduledTimeValid={isScheduledTimeValid}
                  addressText={addressText}
                  setAddressText={setAddressText}
                  addressTitle={addressTitle}
                  setAddressTitle={setAddressTitle}
                  selectedAddressId={selectedAddressId}
                  setSelectedAddressId={setSelectedAddressId}
                  isWritingNewAddress={isWritingNewAddress}
                  setIsWritingNewAddress={setIsWritingNewAddress}
                  streetArea={streetArea}
                  setStreetArea={setStreetArea}
                  setUserEditedStreet={setUserEditedStreet}
                  buildingNo={buildingNo}
                  setBuildingNo={setBuildingNo}
                  floorNo={floorNo}
                  setFloorNo={setFloorNo}
                  apartmentNo={apartmentNo}
                  setApartmentNo={setApartmentNo}
                  landmarkNote={landmarkNote}
                  setLandmarkNote={setLandmarkNote}
                  selectedLandmarkChips={selectedLandmarkChips}
                  saveLabelPreset={saveLabelPreset}
                  setSaveLabelPreset={setSaveLabelPreset}
                  customSaveLabel={customSaveLabel}
                  setCustomSaveLabel={setCustomSaveLabel}
                  setIsMapPickerOpen={setIsMapPickerOpen}
                  savedAddresses={savedAddresses}
                  deletingAddressId={deletingAddressId}
                  saveAddressToProfile={saveAddressToProfile}
                  setSaveAddressToProfile={setSaveAddressToProfile}
                  detectingGps={detectingGps}
                  capturedCoords={capturedCoords}
                  setCapturedCoords={setCapturedCoords}
                  detectedPlaceLabel={detectedPlaceLabel}
                  gpsStatusMessage={gpsStatusMessage}
                  error={error}
                  setError={setError}
                  composedNewAddressDetails={composedNewAddressDetails}
                  isUsingSavedAddress={isUsingSavedAddress}
                  deliveryZoneCheck={deliveryZoneCheck}
                  isOutOfDeliveryZone={isOutOfDeliveryZone}
                  acquireGpsLocation={acquireGpsLocation}
                  handleDeleteSavedAddress={handleDeleteSavedAddress}
                  handleSelectSavedAddress={handleSelectSavedAddress}
                  hasZones={hasZones}
                  setIsZoneModalOpen={setIsZoneModalOpen}
                  autoDetectedZoneName={autoDetectedZoneName}
                  selectedZone={selectedZone}
                  isCustomZone={hasCustomZoneEntered}
                  customZoneName={customZoneName}
                  isZoneSelectionMissing={isZoneSelectionMissing}
                  subtotal={subtotal}
                  freeDeliveryTimeActive={freeDeliveryTimeActive}
                  freeDeliveryThreshold={freeDeliveryThreshold}
                  dealsConditionMet={dealsConditionMet}
                  remainingForFreeDelivery={remainingForFreeDelivery}
                  isFreeDeliveryApplied={isFreeDeliveryApplied}
                  baseDeliveryFee={baseDeliveryFee}
                  deliveryFee={deliveryFee}
                  currentAddressCoords={currentAddressCoords}
                  handleToggleAddressChip={handleToggleAddressChip}
                />
              </CheckoutAccordionSection>

              {/* 3. الدفع والخصم والملاحظات */}
              <CheckoutAccordionSection
                sectionRef={paymentSectionRef}
                stepNumber={3}
                title="الدفع والخصم والملاحظات"
                summary={
                  (paymentMethod === 'CASH'
                    ? 'كاش عند الاستلام'
                    : paymentMethod === 'VODAFONE_CASH'
                    ? 'فودافون كاش'
                    : paymentMethod === 'INSTAPAY'
                    ? 'إنستاباي'
                    : 'بطاقة بنكية') +
                  (appliedPromo ? ` • كوبون ${appliedPromo.code}` : '') +
                  (notes.trim() ? ' • توجد ملاحظات' : '')
                }
                isOpen={openSections.PAYMENT}
                isCompleted={Boolean(paymentMethod)}
                onToggle={() => toggleSection('PAYMENT')}
                nextLabel="التالي: ملخص الفاتورة"
                onNext={() => handleNextFromSection('PAYMENT')}
              >
                <CheckoutPaymentAndPromoSection
                  user={user}
                  onRequireAuth={onRequireAuth}
                  orderType={orderType}
                  paymentConfig={paymentConfig}
                  paymentProofMode={paymentProofMode}
                  paymentMethod={paymentMethod}
                  setPaymentMethod={setPaymentMethod}
                  notes={notes}
                  setNotes={setNotes}
                  useWallet={useWallet}
                  setUseWallet={setUseWallet}
                  walletBalance={walletBalance}
                  loyaltyPoints={loyaltyPoints}
                  pointsRedemptionRate={pointsRedemptionRate}
                  convertingPoints={convertingPoints}
                  copiedField={copiedField}
                  error={error}
                  setError={setError}
                  handleQuickConvertPoints={handleQuickConvertPoints}
                  promoCodeInput={promoCodeInput}
                  setPromoCodeInput={setPromoCodeInput}
                  appliedPromo={appliedPromo}
                  promoLoading={promoLoading}
                  promoError={promoError}
                  setPromoError={setPromoError}
                  paymentSenderPhone={paymentSenderPhone}
                  setPaymentSenderPhone={setPaymentSenderPhone}
                  paymentProofUrl={paymentProofUrl}
                  setPaymentProofUrl={setPaymentProofUrl}
                  uploadingProof={uploadingProof}
                  subtotal={subtotal}
                  isFreeDeliveryApplied={isFreeDeliveryApplied}
                  baseDeliveryFee={baseDeliveryFee}
                  deliveryZoneName={deliveryZoneName}
                  deliveryFee={deliveryFee}
                  discount={discount}
                  preWalletTotal={preWalletTotal}
                  walletDiscount={walletDiscount}
                  total={total}
                  isBranchCashback={isBranchCashback}
                  branchCashbackPct={branchCashbackPct}
                  pointsToEarn={pointsToEarn}
                  isPointsFeatureEnabled={isPointsFeatureEnabled}
                  showSummary={false}
                  cleanEgyptianPhoneInput={cleanEgyptianPhoneInput}
                  isSenderPhoneValid={isSenderPhoneValid}
                  handleCopyText={handleCopyText}
                  handleApplyPromoCode={handleApplyPromoCode}
                  handleRemovePromo={handleRemovePromo}
                  handleProofUpload={handleProofUpload}
                />
              </CheckoutAccordionSection>

              {/* 4. ملخص الفاتورة */}
              <CheckoutAccordionSection
                sectionRef={summarySectionRef}
                stepNumber={4}
                title="ملخص الفاتورة"
                summary={`الإجمالي النهائي: ${total} ج.م`}
                isOpen={openSections.SUMMARY}
                isCompleted={openSections.SUMMARY}
                onToggle={() => toggleSection('SUMMARY')}
              >
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>المجموع الفرعي:</span>
                    <span className="font-bold font-mono">{subtotal} ج.م</span>
                  </div>
                  {orderType === 'DELIVERY' && (
                    <div className="flex justify-between items-center text-slate-600">
                      <span>
                        رسوم التوصيل{deliveryZoneName ? ` (${deliveryZoneName})` : ''}:
                      </span>
                      {hasCustomZoneEntered ? (
                        <span className="font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 text-[11px]">
                          تُحدد من الفرع
                        </span>
                      ) : isFreeDeliveryApplied ? (
                        <div className="flex items-center gap-1.5">
                          {baseDeliveryFee > 0 && (
                            <span className="line-through text-[11px] text-slate-400 font-mono">
                              {baseDeliveryFee} ج.م
                            </span>
                          )}
                          <span className="font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 text-xs">
                            مجاناً ✨
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold font-mono">{deliveryFee} ج.م</span>
                      )}
                    </div>
                  )}
                  {appliedPromo && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>خصم الكوبون ({appliedPromo.code}):</span>
                      <span className="font-mono">-{discount} ج.م</span>
                    </div>
                  )}
                  {walletDiscount > 0 && (
                    <div className="flex justify-between text-indigo-600 font-bold">
                      <span>خصم المحفظة:</span>
                      <span className="font-mono">-{walletDiscount} ج.م</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-black text-slate-900 border-t border-slate-200 pt-2">
                    <span>الإجمالي المطلوب سداده:</span>
                    <span className="text-indigo-700 font-mono text-base">{total} ج.م</span>
                  </div>
                  {isPointsFeatureEnabled && pointsToEarn > 0 && (
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-800 font-bold bg-amber-50 px-2.5 py-1.5 rounded-xl border border-amber-200/80 mt-2">
                      <Gift className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>
                        ستكسب <strong>+{pointsToEarn} نقطة {isBranchCashback ? `كاش باك (${branchCashbackPct}%)` : 'ولاء'}</strong> فور إتمام الطلب
                      </span>
                    </div>
                  )}
                </div>
              </CheckoutAccordionSection>
            </>
          ) : (
            <FinalOrderConfirmationStep
              cart={cart}
              branch={branch}
              user={user}
              orderType={orderType}
              isScheduled={isScheduled}
              scheduledTime={scheduledTime}
              paymentMethod={paymentMethod}
              addressText={addressText}
              customerPhone={customerPhone}
              notes={notes}
              setCheckoutStep={setCheckoutStep}
              countdownSeconds={countdownSeconds}
              countdownTimerRef={countdownTimerRef}
              composedNewAddressDetails={composedNewAddressDetails}
              isUsingSavedAddress={isUsingSavedAddress}
              appliedPromo={appliedPromo}
              subtotal={subtotal}
              deliveryFee={deliveryFee}
              discount={discount}
              walletDiscount={walletDiscount}
              total={total}
              isBranchCashback={isBranchCashback}
              branchCashbackPct={branchCashbackPct}
              pointsToEarn={pointsToEarn}
              isPointsFeatureEnabled={isPointsFeatureEnabled}
              isCustomZone={hasCustomZoneEntered}
              deliveryZoneName={deliveryZoneName}
            />
          )}
        </div>

        {/* الشريط السفلي الثابت لتأكيد الطلب */}
        <div className="p-3 sm:p-4 border-t border-slate-200 bg-white space-y-2 shrink-0 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          {checkoutStep === 'DETAILS' ? (
            <>
              {!user && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-900 font-bold">
                  <div className="flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>يرجى تسجيل الدخول لتأكيد ومتابعة الطلب</span>
                  </div>
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-black shadow-2xs transition-colors shrink-0"
                  >
                    دخول الحساب
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleProceedToConfirmation}
                disabled={
                  loading ||
                  branch.isActive === false ||
                  isBranchFullyClosed ||
                  isBranchOffline ||
                  isBranchBusy ||
                  (isScheduled ? !isScheduledTimeValid : isBranchClosed) ||
                  isOutOfDeliveryZone ||
                  isZoneSelectionMissing
                }
                className={`w-full py-3.5 px-5 rounded-2xl text-xs sm:text-sm font-black shadow-lg transition-all flex items-center justify-between ${
                  loading ||
                  branch.isActive === false ||
                  isBranchFullyClosed ||
                  isBranchOffline ||
                  isBranchBusy ||
                  (isScheduled ? !isScheduledTimeValid : isBranchClosed) ||
                  isOutOfDeliveryZone ||
                  isZoneSelectionMissing
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                    : 'bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white shadow-indigo-600/25 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>
                    {isOutOfDeliveryZone
                      ? 'المطعم خارج نطاق التوصيل'
                      : isZoneSelectionMissing
                      ? 'يرجى اختيار منطقة التوصيل *'
                      : branch.isActive === false
                      ? 'المطعم موقوف حالياً'
                      : isBranchFullyClosed
                      ? 'المطعم مغلق حالياً'
                      : isBranchClosedByHours
                      ? 'المطعم مغلق (خارج مواعيد العمل)'
                      : isBranchBusy
                      ? 'المطعم في فترة استراحة وتجهيز'
                      : isBranchOffline
                      ? 'المطعم غير متصل بالإنترنت حالياً'
                      : isScheduled && !isScheduledTimeValid
                      ? 'المطعم مغلق في هذا التوقيت - اختر موعداً متاحاً'
                      : !isScheduled && isBranchClosed
                      ? 'المطعم مغلق حالياً'
                      : !user
                      ? 'تسجيل الدخول لإتمام الطلب'
                      : 'متابعة لتأكيد الطلب'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="bg-white/20 px-2.5 py-1 rounded-xl font-mono text-xs sm:text-sm">
                    {total} ج.م
                  </span>
                  <ArrowLeft className="w-4 h-4" />
                </div>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
                  setCheckoutStep('DETAILS');
                }}
                disabled={loading}
                className="py-3.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <Pencil className="w-4 h-4 text-slate-600" />
                <span>تعديل الطلب</span>
              </button>

              <button
                type="button"
                onClick={handleFinalSubmitOrder}
                disabled={loading}
                className="flex-1 py-3.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl font-black text-xs sm:text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
              >
                <CheckCircle className="w-5 h-5 shrink-0" />
                <span>
                  {loading
                    ? 'جاري إرسال الطلب...'
                    : `موافق وتأكيد الطلب (${countdownSeconds} ث)`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      <DeliveryZonePickerModal
        capturedCoords={capturedCoords}
        isManualZones={isManualZones}
        hasZones={hasZones}
        selectedZoneId={selectedZoneId}
        setSelectedZoneId={setSelectedZoneId}
        isCustomZone={hasCustomZoneEntered}
        customZoneName={customZoneName}
        onSelectCustomZone={handleSelectCustomZone}
        onSelectStandardZone={handleSelectStandardZone}
        isZoneModalOpen={isZoneModalOpen}
        setIsZoneModalOpen={setIsZoneModalOpen}
        zoneSearchQuery={zoneSearchQuery}
        setZoneSearchQuery={setZoneSearchQuery}
        filteredDeliveryZones={filteredDeliveryZones}
      />

      {/* نافذة الخريطة التفاعلية لتحديد موقع التوصيل بدقة */}
      <LocationPickerModal
        isOpen={isMapPickerOpen}
        onClose={() => setIsMapPickerOpen(false)}
        initialLat={currentAddressCoords?.lat}
        initialLng={currentAddressCoords?.lng}
        initialAddress={streetArea || detectedPlaceLabel || ''}
        title="حدد موقع استلام طلبك على الخريطة"
        pinLabel="موقع استلام طلبك"
        confirmText="تأكيد موقع التوصيل"
        mode="POINT"
        onConfirm={handleMapLocationConfirm}
      />
    </div>
  );
};
