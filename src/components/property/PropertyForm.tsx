"use client";

import React, { useEffect, useState } from "react";
import { SafePropertyImage } from "@/components/ui/SafePropertyImage";
import { preparePropertyImageForUpload } from "@/lib/image-client";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Film,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import {
  createAdminProperty,
  createMyProperty,
  deleteUploadedImage,
  fetchCategories,
  fetchCities,
  fetchLocalities,
  fetchPropertyFormConfig,
  updateAdminProperty,
  updateMyProperty,
  uploadPropertyImages,
  uploadPropertyVideos,
} from "@/lib/api-client";
import {
  AreaUnit,
  CategoryItem,
  CityItem,
  FurnishingStatus,
  ListerRole,
  LocalityItem,
  OwnedProperty,
  PriceOrAreaMode,
  PropertyFormConfigDoc,
  PropertyFormFieldRule,
  PropertyPurpose,
  PropertyVideoItem,
} from "@/types/marketplace";

interface ImageDraft {
  uploadId?: string;
  url: string;
  alt: string;
  isNewUpload?: boolean;
}

interface PropertyFormProps {
  mode: "user" | "admin";
  initialProperty?: OwnedProperty;
  onSuccess: (property: OwnedProperty, message: string) => void;
  onCancel?: () => void;
}

const DEFAULT_MAX_IMAGES = 10;
const DEFAULT_MAX_FILE_MB = 5;
const DEFAULT_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function PropertyForm({
  mode,
  initialProperty,
  onSuccess,
  onCancel,
}: PropertyFormProps) {
  const isEdit = Boolean(initialProperty);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [localities, setLocalities] = useState<LocalityItem[]>([]);
  const [metaLoading, setMetaLoading] = useState(true);

  const [purpose, setPurpose] = useState<PropertyPurpose>(
    initialProperty?.purpose || "sell"
  );
  const [categoryId, setCategoryId] = useState(
    initialProperty?.categoryId ? String(initialProperty.categoryId) : ""
  );
  const [listerRole, setListerRole] = useState<ListerRole>(
    initialProperty?.listerRole || "owner"
  );
  const [listOnMarketplace, setListOnMarketplace] = useState<boolean>(
    initialProperty?.listOnMarketplace !== false
  );
  const [shareEnabled, setShareEnabled] = useState<boolean>(
    initialProperty?.shareEnabled !== false
  );
  const [showListerContactOnShare, setShowListerContactOnShare] = useState<boolean>(
    Boolean(initialProperty?.showListerContactOnShare)
  );
  const [contactDisplayName, setContactDisplayName] = useState(
    initialProperty?.listerContact?.displayName || ""
  );
  const [contactCompany, setContactCompany] = useState(
    initialProperty?.listerContact?.companyOrProject || ""
  );
  const [contactPhone, setContactPhone] = useState(
    initialProperty?.listerContact?.phone || ""
  );

  const [title, setTitle] = useState(initialProperty?.title || "");
  const [description, setDescription] = useState(
    initialProperty?.description || ""
  );
  const [priceMode, setPriceMode] = useState<PriceOrAreaMode>(
    initialProperty?.priceMode || "fixed"
  );
  const [salePrice, setSalePrice] = useState(
    initialProperty?.salePrice ? String(initialProperty.salePrice) : ""
  );
  const [salePriceMin, setSalePriceMin] = useState(
    initialProperty?.salePriceMin ? String(initialProperty.salePriceMin) : ""
  );
  const [salePriceMax, setSalePriceMax] = useState(
    initialProperty?.salePriceMax ? String(initialProperty.salePriceMax) : ""
  );
  const [monthlyRent, setMonthlyRent] = useState(
    initialProperty?.monthlyRent ? String(initialProperty.monthlyRent) : ""
  );
  const [monthlyRentMin, setMonthlyRentMin] = useState(
    initialProperty?.monthlyRentMin ? String(initialProperty.monthlyRentMin) : ""
  );
  const [monthlyRentMax, setMonthlyRentMax] = useState(
    initialProperty?.monthlyRentMax ? String(initialProperty.monthlyRentMax) : ""
  );
  const [securityDeposit, setSecurityDeposit] = useState(
    typeof initialProperty?.securityDeposit === "number"
      ? String(initialProperty.securityDeposit)
      : ""
  );
  const [availableFrom, setAvailableFrom] = useState(
    initialProperty?.availableFrom || ""
  );
  const [cityId, setCityId] = useState(
    initialProperty?.cityId ? String(initialProperty.cityId) : ""
  );
  const [localityId, setLocalityId] = useState(
    initialProperty?.localityId ? String(initialProperty.localityId) : ""
  );
  const [addressLine, setAddressLine] = useState(
    initialProperty?.addressLine || ""
  );
  const [showAddressPublicly, setShowAddressPublicly] = useState(
    Boolean(initialProperty?.showAddressPublicly)
  );
  const [areaMode, setAreaMode] = useState<PriceOrAreaMode>(
    initialProperty?.areaMode || "fixed"
  );
  const [areaValue, setAreaValue] = useState(
    initialProperty?.areaValue ? String(initialProperty.areaValue) : ""
  );
  const [areaValueMin, setAreaValueMin] = useState(
    initialProperty?.areaValueMin ? String(initialProperty.areaValueMin) : ""
  );
  const [areaValueMax, setAreaValueMax] = useState(
    initialProperty?.areaValueMax ? String(initialProperty.areaValueMax) : ""
  );
  const [areaUnit, setAreaUnit] = useState<AreaUnit>(
    initialProperty?.areaUnit || "sqft"
  );
  const [bedrooms, setBedrooms] = useState(
    typeof initialProperty?.bedrooms === "number"
      ? String(initialProperty.bedrooms)
      : ""
  );
  const [bathrooms, setBathrooms] = useState(
    typeof initialProperty?.bathrooms === "number"
      ? String(initialProperty.bathrooms)
      : ""
  );
  const [furnishing, setFurnishing] = useState<FurnishingStatus | "">(
    initialProperty?.furnishing || ""
  );
  const [projectName, setProjectName] = useState(
    initialProperty?.projectName || ""
  );
  const [configuration, setConfiguration] = useState(
    initialProperty?.configuration || ""
  );
  const [facing, setFacing] = useState(initialProperty?.facing || "");
  const [floorNumber, setFloorNumber] = useState(
    initialProperty?.floorNumber || ""
  );
  const [totalFloors, setTotalFloors] = useState(
    typeof initialProperty?.totalFloors === "number"
      ? String(initialProperty.totalFloors)
      : ""
  );
  const [parkingSpaces, setParkingSpaces] = useState(
    initialProperty?.parkingSpaces || ""
  );
  const [possessionStatus, setPossessionStatus] = useState(
    initialProperty?.possessionStatus || ""
  );
  const [propertyAge, setPropertyAge] = useState(
    initialProperty?.propertyAge || ""
  );
  const [reraId, setReraId] = useState(initialProperty?.reraId || "");
  const [brochureUrl, setBrochureUrl] = useState(
    initialProperty?.brochureUrl || ""
  );
  const [highlightsText, setHighlightsText] = useState(
    (initialProperty?.highlights || []).join("\n")
  );
  const [amenitiesText, setAmenitiesText] = useState(
    (initialProperty?.amenities || []).join(", ")
  );
  const [images, setImages] = useState<ImageDraft[]>(
    (initialProperty?.images || []).map((img) => ({
      uploadId: img.uploadId ? String(img.uploadId) : undefined,
      url: img.url,
      alt: img.alt || "",
    }))
  );
  const [videos, setVideos] = useState<PropertyVideoItem[]>(
    (initialProperty?.videos || []).map((vid) => ({
      kind: vid.kind,
      uploadId: vid.uploadId ? String(vid.uploadId) : undefined,
      url: vid.url,
      storageKey: vid.storageKey,
      title: vid.title || "",
    }))
  );
  const [videoLinkInput, setVideoLinkInput] = useState("");
  const [videoLinkTitle, setVideoLinkTitle] = useState("");
  const [uploadingVideo, setUploadingVideo] = useState(false);

  // Admin-only create/feature options
  const [adminStatus, setAdminStatus] = useState<
    "published" | "pending" | "inactive"
  >("published");
  const [featured, setFeatured] = useState(Boolean(initialProperty?.featured));
  const [featuredOrder, setFeaturedOrder] = useState(
    String(initialProperty?.featuredOrder ?? 0)
  );

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formConfig, setFormConfig] = useState<PropertyFormConfigDoc | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCategories(), fetchCities()])
      .then(([cats, cts]) => {
        if (!active) return;
        setCategories(cats);
        setCities(cts);
        if (!categoryId && cats[0]) setCategoryId(cats[0]._id);
      })
      .catch(() => {
        if (active) setErrorMsg("Failed to load categories and cities.");
      })
      .finally(() => {
        if (active) setMetaLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryId]);

  useEffect(() => {
    let active = true;
    if (!cityId) {
      setLocalities([]);
      return;
    }
    fetchLocalities(cityId)
      .then((locs) => {
        if (!active) return;
        setLocalities(locs);
        if (
          localityId &&
          !locs.some((l) => l._id === localityId)
        ) {
          setLocalityId("");
        }
      })
      .catch(() => {
        if (active) setLocalities([]);
      });
    return () => {
      active = false;
    };
  }, [cityId, localityId]);

  useEffect(() => {
    let active = true;
    fetchPropertyFormConfig(purpose, categoryId || undefined)
      .then((cfg) => {
        if (active) setFormConfig(cfg);
      })
      .catch(() => {
        if (active) setFormConfig(null);
      });
    return () => {
      active = false;
    };
  }, [purpose, categoryId]);

  const selectedCategory = categories.find((c) => c._id === categoryId);

  const ruleMap = React.useMemo(() => {
    const map: Record<string, PropertyFormFieldRule> = {};
    for (const f of formConfig?.fields || []) {
      map[f.key] = f;
    }
    return map;
  }, [formConfig]);

  const getRule = (key: PropertyFormFieldRule["key"]) => ruleMap[key];
  const isEnabled = (key: PropertyFormFieldRule["key"], fallback = true) => {
    const r = getRule(key);
    return r ? r.enabled : fallback;
  };
  const isRequired = (key: PropertyFormFieldRule["key"], fallback = false) => {
    const r = getRule(key);
    return r ? r.enabled && r.required : fallback;
  };

  const imageRules = formConfig?.imageRules || {
    minImages: 0,
    maxImages: DEFAULT_MAX_IMAGES,
    allowedFormats: DEFAULT_ALLOWED_TYPES,
    maxFileSizeMb: DEFAULT_MAX_FILE_MB,
    recommendedDimensions: "1600x900",
  };
  const maxImagesLimit = imageRules.maxImages || DEFAULT_MAX_IMAGES;
  const maxFileBytesLimit = (imageRules.maxFileSizeMb || DEFAULT_MAX_FILE_MB) * 1024 * 1024;
  const allowedImageTypes = new Set(
    imageRules.allowedFormats?.length ? imageRules.allowedFormats : DEFAULT_ALLOWED_TYPES
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = "";
    if (fileList.length === 0) return;

    setErrorMsg(null);
    if (images.length + fileList.length > maxImagesLimit) {
      setErrorMsg(`You can upload up to ${maxImagesLimit} images per property.`);
      return;
    }

    setUploading(true);
    try {
      // Compress/convert (e.g. iPhone HEIC or large camera photos) and upload
      // one image per request so we never exceed serverless payload limits.
      const maxTarget = Math.min(maxFileBytesLimit, 1.8 * 1024 * 1024);
      for (const rawFile of fileList) {
        const prepared = await preparePropertyImageForUpload(rawFile, {
          maxTargetBytes: maxTarget,
          allowedMimes: allowedImageTypes,
        });
        if (prepared.size > maxFileBytesLimit) {
          throw new Error(
            `"${rawFile.name}" exceeds the ${imageRules.maxFileSizeMb} MB file limit.`
          );
        }
        const uploaded = await uploadPropertyImages([prepared]);
        setImages((prev) => [
          ...prev,
          ...uploaded.map((u) => ({
            uploadId: u.uploadId,
            url: u.url,
            alt: "",
            isNewUpload: true,
          })),
        ]);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Image upload failed."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async (index: number) => {
    const target = images[index];
    setImages((prev) => prev.filter((_, i) => i !== index));
    if (target?.isNewUpload && target.uploadId) {
      try {
        await deleteUploadedImage(target.uploadId);
      } catch {
        // Ignore cleanup failure
      }
    }
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = temp;
      return next;
    });
  };

  const handleVideoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = "";
    if (fileList.length === 0) return;

    setErrorMsg(null);
    if (videos.length + fileList.length > 5) {
      setErrorMsg("You can attach up to 5 videos per property.");
      return;
    }

    for (const f of fileList) {
      if (f.type !== "video/mp4" && f.type !== "video/webm") {
        setErrorMsg("Only MP4 and WebM video uploads are supported.");
        return;
      }
      if (f.size > 30 * 1024 * 1024) {
        setErrorMsg(`Video "${f.name}" exceeds the 30 MB upload limit.`);
        return;
      }
    }

    setUploadingVideo(true);
    try {
      const uploaded = await uploadPropertyVideos(fileList);
      setVideos((prev) => [
        ...prev,
        ...uploaded.map((u) => ({
          kind: "upload" as const,
          uploadId: u.uploadId,
          url: u.url,
          storageKey: u.storageKey,
          title: "",
        })),
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Video upload failed."
      );
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleAddVideoLink = () => {
    const trimmed = videoLinkInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      setErrorMsg("Video link must start with http:// or https://.");
      return;
    }
    if (videos.length >= 5) {
      setErrorMsg("You can attach up to 5 videos per property.");
      return;
    }
    setErrorMsg(null);
    setVideos((prev) => [
      ...prev,
      {
        kind: "link",
        url: trimmed,
        title: videoLinkTitle.trim(),
      },
    ]);
    setVideoLinkInput("");
    setVideoLinkTitle("");
  };

  const handleRemoveVideo = async (index: number) => {
    const target = videos[index];
    setVideos((prev) => prev.filter((_, i) => i !== index));
    if (target?.kind === "upload" && target.uploadId) {
      try {
        await deleteUploadedImage(target.uploadId);
      } catch {
        // Ignore cleanup failure
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!categoryId || !cityId || !localityId) {
      setErrorMsg("Please select category, city, and locality.");
      return;
    }

    if (isEnabled("title")) {
      if (title.trim().length < 5) {
        setErrorMsg(`${getRule("title")?.label || "Title"} must be at least 5 characters.`);
        return;
      }
    }
    if (isEnabled("description")) {
      if (description.trim().length < 20) {
        setErrorMsg(
          `${getRule("description")?.label || "Description"} must be at least 20 characters.`
        );
        return;
      }
    }
    const parsedArea = Number(areaValue);
    const parsedAreaMin = Number(areaValueMin);
    const parsedAreaMax = Number(areaValueMax);
    const areaRule = getRule("areaValue");
    if (areaMode === "range") {
      if (!Number.isFinite(parsedAreaMin) || parsedAreaMin <= 0) {
        setErrorMsg("Please enter a valid minimum area size.");
        return;
      }
      if (!Number.isFinite(parsedAreaMax) || parsedAreaMax < parsedAreaMin) {
        setErrorMsg("Maximum area must be greater than or equal to minimum area.");
        return;
      }
    } else if (isEnabled("areaValue", true)) {
      if (isRequired("areaValue", true) && (!Number.isFinite(parsedArea) || parsedArea <= 0)) {
        setErrorMsg("Please enter a valid positive area value.");
        return;
      }
      if (areaRule?.minValue != null && parsedArea < areaRule.minValue) {
        setErrorMsg(`${areaRule.label} must be at least ${areaRule.minValue}.`);
        return;
      }
      if (areaRule?.maxValue != null && parsedArea > areaRule.maxValue) {
        setErrorMsg(`${areaRule.label} must be at most ${areaRule.maxValue}.`);
        return;
      }
    }

    if (purpose === "sell") {
      if (priceMode === "range") {
        const minVal = Number(salePriceMin);
        const maxVal = Number(salePriceMax);
        if (!Number.isFinite(minVal) || minVal <= 0) {
          setErrorMsg("Please enter a valid minimum sale price.");
          return;
        }
        if (!Number.isFinite(maxVal) || maxVal < minVal) {
          setErrorMsg("Maximum sale price must be greater than or equal to minimum.");
          return;
        }
      } else if (isEnabled("salePrice", true)) {
        const sp = Number(salePrice);
        const spRule = getRule("salePrice");
        if (isRequired("salePrice", true) && (!Number.isFinite(sp) || sp <= 0)) {
          setErrorMsg("Please enter a valid positive sale price.");
          return;
        }
        if (salePrice !== "" && spRule?.minValue != null && sp < spRule.minValue) {
          setErrorMsg(`${spRule.label} must be at least ${spRule.minValue}.`);
          return;
        }
        if (salePrice !== "" && spRule?.maxValue != null && sp > spRule.maxValue) {
          setErrorMsg(`${spRule.label} must be at most ${spRule.maxValue}.`);
          return;
        }
      }
    }

    if (purpose === "rent") {
      if (priceMode === "range") {
        const minVal = Number(monthlyRentMin);
        const maxVal = Number(monthlyRentMax);
        if (!Number.isFinite(minVal) || minVal <= 0) {
          setErrorMsg("Please enter a valid minimum monthly rent.");
          return;
        }
        if (!Number.isFinite(maxVal) || maxVal < minVal) {
          setErrorMsg("Maximum monthly rent must be greater than or equal to minimum.");
          return;
        }
      } else if (isEnabled("monthlyRent", true)) {
        const mr = Number(monthlyRent);
        const mrRule = getRule("monthlyRent");
        if (isRequired("monthlyRent", true) && (!Number.isFinite(mr) || mr <= 0)) {
          setErrorMsg("Please enter a valid positive monthly rent.");
          return;
        }
        if (monthlyRent !== "" && mrRule?.minValue != null && mr < mrRule.minValue) {
          setErrorMsg(`${mrRule.label} must be at least ${mrRule.minValue}.`);
          return;
        }
        if (monthlyRent !== "" && mrRule?.maxValue != null && mr > mrRule.maxValue) {
          setErrorMsg(`${mrRule.label} must be at most ${mrRule.maxValue}.`);
          return;
        }
      }
    }
    if (isRequired("bedrooms", false) && selectedCategory?.supportsBedrooms && bedrooms.trim() === "") {
      setErrorMsg(`${getRule("bedrooms")?.label || "Bedrooms"} is required.`);
      return;
    }
    if (isRequired("bathrooms", false) && selectedCategory?.supportsBathrooms && bathrooms.trim() === "") {
      setErrorMsg(`${getRule("bathrooms")?.label || "Bathrooms"} is required.`);
      return;
    }
    if (isRequired("furnishing", false) && selectedCategory?.supportsFurnishing && !furnishing) {
      setErrorMsg(`${getRule("furnishing")?.label || "Furnishing"} is required.`);
      return;
    }
    if (isRequired("addressLine", false) && !addressLine.trim()) {
      setErrorMsg(`${getRule("addressLine")?.label || "Address"} is required.`);
      return;
    }
    if (images.length < (imageRules.minImages || 0)) {
      setErrorMsg(
        `Please upload at least ${imageRules.minImages} property image(s).`
      );
      return;
    }
    if (images.length > maxImagesLimit) {
      setErrorMsg(`Maximum ${maxImagesLimit} property images allowed.`);
      return;
    }

    const payload: Record<string, unknown> = {
      purpose,
      categoryId,
      listerRole,
      listOnMarketplace: mode === "user" ? listOnMarketplace : true,
      shareEnabled,
      showListerContactOnShare,
      listerContact: {
        displayName: contactDisplayName.trim(),
        companyOrProject: contactCompany.trim(),
        phone: contactPhone.trim(),
      },
      title: title.trim(),
      description: description.trim(),
      cityId,
      localityId,
      addressLine: addressLine.trim() || undefined,
      showAddressPublicly,
      priceMode,
      areaMode,
      areaUnit,
      projectName: projectName.trim() || undefined,
      configuration: configuration.trim() || undefined,
      facing: facing.trim() || undefined,
      floorNumber: floorNumber.trim() || undefined,
      totalFloors: totalFloors.trim() !== "" ? Number(totalFloors) : undefined,
      parkingSpaces: parkingSpaces.trim() || undefined,
      possessionStatus: possessionStatus.trim() || undefined,
      propertyAge: propertyAge.trim() || undefined,
      reraId: reraId.trim() || undefined,
      brochureUrl: brochureUrl.trim(),
      highlights: highlightsText
        .split(/\r?\n/)
        .map((h) => h.trim())
        .filter(Boolean),
      amenities: amenitiesText
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
      images: images
        .filter((img) => Boolean(img.uploadId))
        .map((img, idx) => ({
          uploadId: img.uploadId,
          alt: img.alt.trim(),
          sortOrder: idx,
        })),
      videos: videos.map((vid, idx) =>
        vid.kind === "upload"
          ? {
              kind: "upload",
              uploadId: vid.uploadId,
              title: (vid.title || "").trim(),
              sortOrder: idx,
            }
          : {
              kind: "link",
              url: vid.url.trim(),
              title: (vid.title || "").trim(),
              sortOrder: idx,
            }
      ),
    };

    if (areaMode === "range") {
      payload.areaValueMin = parsedAreaMin;
      payload.areaValueMax = parsedAreaMax;
      payload.areaValue = parsedAreaMin;
    } else {
      payload.areaValue = parsedArea;
    }

    if (purpose === "sell") {
      if (priceMode === "range") {
        payload.salePriceMin = Number(salePriceMin);
        payload.salePriceMax = Number(salePriceMax);
        payload.salePrice = Number(salePriceMin);
      } else {
        payload.salePrice = Number(salePrice);
      }
    } else {
      if (priceMode === "range") {
        payload.monthlyRentMin = Number(monthlyRentMin);
        payload.monthlyRentMax = Number(monthlyRentMax);
        payload.monthlyRent = Number(monthlyRentMin);
      } else {
        payload.monthlyRent = Number(monthlyRent);
      }
      if (securityDeposit.trim() !== "") {
        payload.securityDeposit = Number(securityDeposit);
      }
      if (availableFrom.trim() !== "") {
        payload.availableFrom = availableFrom.trim();
      }
    }

    if (selectedCategory?.supportsBedrooms && bedrooms.trim() !== "") {
      payload.bedrooms = Number(bedrooms);
    }
    if (selectedCategory?.supportsBathrooms && bathrooms.trim() !== "") {
      payload.bathrooms = Number(bathrooms);
    }
    if (selectedCategory?.supportsFurnishing && furnishing !== "") {
      payload.furnishing = furnishing;
    }

    if (mode === "admin") {
      if (!isEdit) payload.status = adminStatus;
      payload.featured = featured;
      payload.featuredOrder = Number(featuredOrder) || 0;
    }

    setSubmitting(true);
    try {
      let res;
      if (mode === "admin") {
        res = isEdit
          ? await updateAdminProperty(initialProperty!._id, payload)
          : await createAdminProperty(payload);
      } else {
        res = isEdit
          ? await updateMyProperty(initialProperty!._id, payload)
          : await createMyProperty(payload);
      }
      setSuccessMsg(res.message);
      onSuccess(res.data.property, res.message);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save property."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (metaLoading) {
    return (
      <div className="flex items-center justify-center rounded-md border border-stone-200 bg-white py-16 text-sm text-stone-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Loading property form...</span>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-8 rounded-md border border-stone-200 bg-white p-6 sm:p-8"
    >
      {mode === "user" && isEdit && initialProperty?.status === "published" && (
        <div className="rounded border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          Note: Updating title, description, purpose, category, price, location,
          area, or images on a published listing will return it to{" "}
          <strong>Pending Review</strong> for Super Admin approval.
        </div>
      )}

      {/* Lister Role & Visibility / Share Option */}
      {mode === "user" && (
        <div className="space-y-4 rounded-md border border-stone-200 bg-stone-50/70 p-5">
          <div>
            <h2 className="font-serif text-xl font-semibold text-stone-900">
              Your Role &amp; Sharing Preference
            </h2>
            <p className="mt-1 text-xs text-stone-600">
              Choose whether to list this property on KulMitra&apos;s public
              marketplace or keep it unlisted and share only via your generated
              link.
            </p>
          </div>

          <div>
            <span className="block text-xs font-medium text-stone-700">
              Posting As
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-2 rounded bg-stone-200/70 p-1">
              {(
                [
                  { value: "owner", label: "Owner" },
                  { value: "broker", label: "Broker / Agent" },
                  { value: "builder", label: "Builder / Developer" },
                ] as const
              ).map((role) => (
                <button
                  key={role.value}
                  type="button"
                  onClick={() => setListerRole(role.value)}
                  className={`rounded py-2 text-xs font-semibold transition-colors ${
                    listerRole === role.value
                      ? "bg-white text-stone-900 shadow-sm"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {role.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label
              className={`cursor-pointer rounded-md border p-3.5 transition-colors ${
                listOnMarketplace
                  ? "border-forest-700 bg-white ring-1 ring-forest-700"
                  : "border-stone-200 bg-white/70 hover:bg-white"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="listing-visibility"
                  checked={listOnMarketplace}
                  onChange={() => setListOnMarketplace(true)}
                  className="mt-0.5 h-4 w-4 text-forest-700"
                />
                <div>
                  <p className="text-xs font-semibold text-stone-900">
                    List on KulMitra Marketplace + Share Link
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-stone-600">
                    Appears in public Buy / Rent search after Super Admin
                    review, plus generates a shareable link.
                  </p>
                </div>
              </div>
            </label>

            <label
              className={`cursor-pointer rounded-md border p-3.5 transition-colors ${
                !listOnMarketplace
                  ? "border-forest-700 bg-white ring-1 ring-forest-700"
                  : "border-stone-200 bg-white/70 hover:bg-white"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="listing-visibility"
                  checked={!listOnMarketplace}
                  onChange={() => {
                    setListOnMarketplace(false);
                    setShareEnabled(true);
                  }}
                  className="mt-0.5 h-4 w-4 text-forest-700"
                />
                <div>
                  <p className="text-xs font-semibold text-stone-900">
                    Private Share Link Only (Do Not List Publicly)
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-stone-600">
                    Hidden from Buy / Rent search. Immediately generates a
                    shareable link you can copy and send to clients.
                  </p>
                </div>
              </div>
            </label>
          </div>

          <div className="space-y-3 border-t border-stone-200 pt-3">
            <label className="flex items-center gap-2 text-xs text-stone-800">
              <input
                type="checkbox"
                checked={shareEnabled}
                disabled={!listOnMarketplace}
                onChange={(e) => setShareEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-stone-300 text-forest-700"
              />
              <span>Enable shareable link (`/share/...`) for this property</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-stone-800">
              <input
                type="checkbox"
                checked={showListerContactOnShare}
                onChange={(e) => setShowListerContactOnShare(e.target.checked)}
                className="h-4 w-4 rounded border-stone-300 text-forest-700"
              />
              <span>
                Show my contact card (name, company/project &amp; phone/WhatsApp)
                on the shared link page
              </span>
            </label>

            {showListerContactOnShare && (
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                <input
                  type="text"
                  value={contactDisplayName}
                  onChange={(e) => setContactDisplayName(e.target.value)}
                  placeholder="Display name (defaults to profile)"
                  className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                />
                <input
                  type="text"
                  value={contactCompany}
                  onChange={(e) => setContactCompany(e.target.value)}
                  placeholder="Firm / Builder / Project (optional)"
                  className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                />
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Phone / WhatsApp (defaults to profile)"
                  className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Basic Details */}
      <div className="space-y-5">
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          Basic Details
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-medium text-stone-700">
              Listing Purpose <span className="text-terracotta-600">*</span>
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2 rounded bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => setPurpose("sell")}
                className={`rounded py-2 text-xs font-semibold transition-colors ${
                  purpose === "sell"
                    ? "bg-forest-700 text-stone-50"
                    : "text-stone-700 hover:text-stone-900"
                }`}
              >
                Sell (For Buy)
              </button>
              <button
                type="button"
                onClick={() => setPurpose("rent")}
                className={`rounded py-2 text-xs font-semibold transition-colors ${
                  purpose === "rent"
                    ? "bg-forest-700 text-stone-50"
                    : "text-stone-700 hover:text-stone-900"
                }`}
              >
                Rent (Monthly Lease)
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="prop-category"
              className="block text-xs font-medium text-stone-700"
            >
              Property Type / Category{" "}
              <span className="text-terracotta-600">*</span>
            </label>
            <select
              id="prop-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            >
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isEnabled("title", true) && (
          <div>
            <label
              htmlFor="prop-title"
              className="block text-xs font-medium text-stone-700"
            >
              {getRule("title")?.label || "Listing Title"}{" "}
              {isRequired("title", true) && (
                <span className="text-terracotta-600">*</span>
              )}
            </label>
            <input
              id="prop-title"
              type="text"
              required={isRequired("title", true)}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                getRule("title")?.placeholder ||
                "e.g. Sunlit 3 BHK Apartment Near Indiranagar"
              }
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>
        )}

        {isEnabled("description", true) && (
          <div>
            <label
              htmlFor="prop-description"
              className="block text-xs font-medium text-stone-700"
            >
              {getRule("description")?.label || "Description"}{" "}
              {isRequired("description", true) && (
                <span className="text-terracotta-600">*</span>
              )}
            </label>
            <textarea
              id="prop-description"
              rows={4}
              required={isRequired("description", true)}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                getRule("description")?.placeholder ||
                "Describe layout, daylight, surroundings, and key highlights (min 20 characters)..."
              }
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>
        )}
      </div>

      {/* Pricing & Specifications */}
      <div className="space-y-5 border-t border-stone-200 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Pricing &amp; Dimensions
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="inline-flex rounded border border-stone-200 bg-stone-100 p-0.5">
              <button
                type="button"
                onClick={() => setPriceMode("fixed")}
                className={`rounded px-2.5 py-1 font-medium ${
                  priceMode === "fixed"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-600"
                }`}
              >
                Fixed Price
              </button>
              <button
                type="button"
                onClick={() => setPriceMode("range")}
                className={`rounded px-2.5 py-1 font-medium ${
                  priceMode === "range"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-600"
                }`}
              >
                Price Range
              </button>
            </div>
            <div className="inline-flex rounded border border-stone-200 bg-stone-100 p-0.5">
              <button
                type="button"
                onClick={() => setAreaMode("fixed")}
                className={`rounded px-2.5 py-1 font-medium ${
                  areaMode === "fixed"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-600"
                }`}
              >
                Fixed Size
              </button>
              <button
                type="button"
                onClick={() => setAreaMode("range")}
                className={`rounded px-2.5 py-1 font-medium ${
                  areaMode === "range"
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-600"
                }`}
              >
                Size Range
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {purpose === "sell" && priceMode === "range" && (
            <>
              <div>
                <label
                  htmlFor="prop-sale-min"
                  className="block text-xs font-medium text-stone-700"
                >
                  Min Sale Price (₹ INR) <span className="text-terracotta-600">*</span>
                </label>
                <input
                  id="prop-sale-min"
                  type="number"
                  min={1}
                  required
                  value={salePriceMin}
                  onChange={(e) => setSalePriceMin(e.target.value)}
                  placeholder="e.g. 8500000"
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="prop-sale-max"
                  className="block text-xs font-medium text-stone-700"
                >
                  Max Sale Price (₹ INR) <span className="text-terracotta-600">*</span>
                </label>
                <input
                  id="prop-sale-max"
                  type="number"
                  min={1}
                  required
                  value={salePriceMax}
                  onChange={(e) => setSalePriceMax(e.target.value)}
                  placeholder="e.g. 12500000"
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
                />
              </div>
            </>
          )}

          {purpose === "sell" && priceMode === "fixed" && isEnabled("salePrice", true) && (
            <div style={{ order: getRule("salePrice")?.order ?? 3 }}>
              <label
                htmlFor="prop-sale-price"
                className="block text-xs font-medium text-stone-700"
              >
                {getRule("salePrice")?.label || "Sale Price (₹ INR)"}{" "}
                {isRequired("salePrice", purpose === "sell") && (
                  <span className="text-terracotta-600">*</span>
                )}
              </label>
              <input
                id="prop-sale-price"
                type="number"
                min={getRule("salePrice")?.minValue ?? 1}
                max={getRule("salePrice")?.maxValue}
                required={isRequired("salePrice", purpose === "sell")}
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder={getRule("salePrice")?.placeholder || "e.g. 12500000"}
                className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
              />
            </div>
          )}

          {purpose === "rent" && priceMode === "range" && (
            <>
              <div>
                <label
                  htmlFor="prop-rent-min"
                  className="block text-xs font-medium text-stone-700"
                >
                  Min Monthly Rent (₹ INR) <span className="text-terracotta-600">*</span>
                </label>
                <input
                  id="prop-rent-min"
                  type="number"
                  min={1}
                  required
                  value={monthlyRentMin}
                  onChange={(e) => setMonthlyRentMin(e.target.value)}
                  placeholder="e.g. 32000"
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="prop-rent-max"
                  className="block text-xs font-medium text-stone-700"
                >
                  Max Monthly Rent (₹ INR) <span className="text-terracotta-600">*</span>
                </label>
                <input
                  id="prop-rent-max"
                  type="number"
                  min={1}
                  required
                  value={monthlyRentMax}
                  onChange={(e) => setMonthlyRentMax(e.target.value)}
                  placeholder="e.g. 48000"
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
                />
              </div>
            </>
          )}

          {purpose === "rent" && priceMode === "fixed" && isEnabled("monthlyRent", true) && (
            <div style={{ order: getRule("monthlyRent")?.order ?? 4 }}>
              <label
                htmlFor="prop-monthly-rent"
                className="block text-xs font-medium text-stone-700"
              >
                {getRule("monthlyRent")?.label || "Monthly Rent (₹ INR)"}{" "}
                {isRequired("monthlyRent", purpose === "rent") && (
                  <span className="text-terracotta-600">*</span>
                )}
              </label>
              <input
                id="prop-monthly-rent"
                type="number"
                min={getRule("monthlyRent")?.minValue ?? 1}
                max={getRule("monthlyRent")?.maxValue}
                required={isRequired("monthlyRent", purpose === "rent")}
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                placeholder={getRule("monthlyRent")?.placeholder || "e.g. 42000"}
                className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
              />
            </div>
          )}

          {isEnabled("securityDeposit", purpose === "rent") && (
            <div style={{ order: getRule("securityDeposit")?.order ?? 5 }}>
              <label
                htmlFor="prop-deposit"
                className="block text-xs font-medium text-stone-700"
              >
                {getRule("securityDeposit")?.label || "Security Deposit (₹, Optional)"}{" "}
                {isRequired("securityDeposit", false) && (
                  <span className="text-terracotta-600">*</span>
                )}
              </label>
              <input
                id="prop-deposit"
                type="number"
                min={getRule("securityDeposit")?.minValue ?? 0}
                max={getRule("securityDeposit")?.maxValue}
                required={isRequired("securityDeposit", false)}
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(e.target.value)}
                placeholder={getRule("securityDeposit")?.placeholder || "e.g. 150000"}
                className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
              />
            </div>
          )}

          {isEnabled("availableFrom", purpose === "rent") && (
            <div style={{ order: getRule("availableFrom")?.order ?? 6 }}>
              <label
                htmlFor="prop-available-from"
                className="block text-xs font-medium text-stone-700"
              >
                {getRule("availableFrom")?.label || "Available From (Optional)"}{" "}
                {isRequired("availableFrom", false) && (
                  <span className="text-terracotta-600">*</span>
                )}
              </label>
              <input
                id="prop-available-from"
                type="text"
                required={isRequired("availableFrom", false)}
                value={availableFrom}
                onChange={(e) => setAvailableFrom(e.target.value)}
                placeholder={
                  getRule("availableFrom")?.placeholder || "Immediate or YYYY-MM-DD"
                }
                className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
              />
            </div>
          )}

          {areaMode === "range" ? (
            <>
              <div>
                <label
                  htmlFor="prop-area-min"
                  className="block text-xs font-medium text-stone-700"
                >
                  Min Area Size <span className="text-terracotta-600">*</span>
                </label>
                <input
                  id="prop-area-min"
                  type="number"
                  min={1}
                  required
                  value={areaValueMin}
                  onChange={(e) => setAreaValueMin(e.target.value)}
                  placeholder="e.g. 1200"
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="prop-area-max"
                  className="block text-xs font-medium text-stone-700"
                >
                  Max Area Size <span className="text-terracotta-600">*</span>
                </label>
                <input
                  id="prop-area-max"
                  type="number"
                  min={1}
                  required
                  value={areaValueMax}
                  onChange={(e) => setAreaValueMax(e.target.value)}
                  placeholder="e.g. 1850"
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
                />
              </div>
            </>
          ) : (
            isEnabled("areaValue", true) && (
              <div style={{ order: getRule("areaValue")?.order ?? 7 }}>
                <label
                  htmlFor="prop-area-value"
                  className="block text-xs font-medium text-stone-700"
                >
                  {getRule("areaValue")?.label || "Area Size"}{" "}
                  {isRequired("areaValue", true) && (
                    <span className="text-terracotta-600">*</span>
                  )}
                </label>
                <input
                  id="prop-area-value"
                  type="number"
                  min={getRule("areaValue")?.minValue ?? 1}
                  max={getRule("areaValue")?.maxValue}
                  required={isRequired("areaValue", true)}
                  value={areaValue}
                  onChange={(e) => setAreaValue(e.target.value)}
                  placeholder={getRule("areaValue")?.placeholder || "e.g. 1650"}
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 tabular-nums focus:border-forest-700 focus:bg-white"
                />
              </div>
            )
          )}

          {isEnabled("areaUnit", true) && (
            <div style={{ order: getRule("areaUnit")?.order ?? 8 }}>
              <label
                htmlFor="prop-area-unit"
                className="block text-xs font-medium text-stone-700"
              >
                {getRule("areaUnit")?.label || "Area Unit"}{" "}
                {isRequired("areaUnit", true) && (
                  <span className="text-terracotta-600">*</span>
                )}
              </label>
              <select
                id="prop-area-unit"
                value={areaUnit}
                onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
              >
                {(getRule("areaUnit")?.options?.length
                  ? getRule("areaUnit")!.options!
                  : ["sqft", "sqyd", "acre"]
                ).map((unit) => (
                  <option key={unit} value={unit}>
                    {unit === "sqft" ? "sq. ft." : unit === "sqyd" ? "sq. yd." : unit}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {((selectedCategory?.supportsBedrooms && isEnabled("bedrooms", true)) ||
          (selectedCategory?.supportsBathrooms && isEnabled("bathrooms", true)) ||
          (selectedCategory?.supportsFurnishing && isEnabled("furnishing", true))) && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {selectedCategory?.supportsBedrooms && isEnabled("bedrooms", true) && (
              <div style={{ order: getRule("bedrooms")?.order ?? 9 }}>
                <label
                  htmlFor="prop-bedrooms"
                  className="block text-xs font-medium text-stone-700"
                >
                  {getRule("bedrooms")?.label || "Bedrooms (Optional)"}{" "}
                  {isRequired("bedrooms", false) && (
                    <span className="text-terracotta-600">*</span>
                  )}
                </label>
                <input
                  id="prop-bedrooms"
                  type="number"
                  min={getRule("bedrooms")?.minValue ?? 0}
                  max={getRule("bedrooms")?.maxValue ?? 50}
                  required={isRequired("bedrooms", false)}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  placeholder={getRule("bedrooms")?.placeholder || ""}
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
                />
              </div>
            )}

            {selectedCategory?.supportsBathrooms && isEnabled("bathrooms", true) && (
              <div style={{ order: getRule("bathrooms")?.order ?? 10 }}>
                <label
                  htmlFor="prop-bathrooms"
                  className="block text-xs font-medium text-stone-700"
                >
                  {getRule("bathrooms")?.label || "Bathrooms (Optional)"}{" "}
                  {isRequired("bathrooms", false) && (
                    <span className="text-terracotta-600">*</span>
                  )}
                </label>
                <input
                  id="prop-bathrooms"
                  type="number"
                  min={getRule("bathrooms")?.minValue ?? 0}
                  max={getRule("bathrooms")?.maxValue ?? 50}
                  required={isRequired("bathrooms", false)}
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                  placeholder={getRule("bathrooms")?.placeholder || ""}
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
                />
              </div>
            )}

            {selectedCategory?.supportsFurnishing && isEnabled("furnishing", true) && (
              <div style={{ order: getRule("furnishing")?.order ?? 11 }}>
                <label
                  htmlFor="prop-furnishing"
                  className="block text-xs font-medium text-stone-700"
                >
                  {getRule("furnishing")?.label || "Furnishing (Optional)"}{" "}
                  {isRequired("furnishing", false) && (
                    <span className="text-terracotta-600">*</span>
                  )}
                </label>
                <select
                  id="prop-furnishing"
                  value={furnishing}
                  required={isRequired("furnishing", false)}
                  onChange={(e) =>
                    setFurnishing(e.target.value as FurnishingStatus | "")
                  }
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
                >
                  <option value="">Select furnishing</option>
                  {(getRule("furnishing")?.options?.length
                    ? getRule("furnishing")!.options!
                    : ["furnished", "semi-furnished", "unfurnished"]
                  ).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === "semi-furnished"
                        ? "Semi-Furnished"
                        : opt.charAt(0).toUpperCase() + opt.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {isEnabled("amenities", true) && (
          <div>
            <label
              htmlFor="prop-amenities"
              className="block text-xs font-medium text-stone-700"
            >
              {getRule("amenities")?.label || "Amenities (Comma-separated, Optional)"}{" "}
              {isRequired("amenities", false) && (
                <span className="text-terracotta-600">*</span>
              )}
            </label>
            <input
              id="prop-amenities"
              type="text"
              value={amenitiesText}
              onChange={(e) => setAmenitiesText(e.target.value)}
              placeholder={
                getRule("amenities")?.placeholder ||
                "Covered parking, Lift access, Power backup"
              }
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>
        )}
      </div>

      {/* Extended Project & Property Specifications */}
      <div className="space-y-5 border-t border-stone-200 pt-6">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Extended Details &amp; Highlights
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Optional details for buyers, brokers, and builder projects.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="prop-project-name"
              className="block text-xs font-medium text-stone-700"
            >
              Project / Society Name
            </label>
            <input
              id="prop-project-name"
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Prestige Lakeside"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="prop-configuration"
              className="block text-xs font-medium text-stone-700"
            >
              Configuration / Unit Mix
            </label>
            <input
              id="prop-configuration"
              type="text"
              value={configuration}
              onChange={(e) => setConfiguration(e.target.value)}
              placeholder="e.g. 2 & 3 BHK / Corner Plot"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="prop-possession"
              className="block text-xs font-medium text-stone-700"
            >
              Possession Status
            </label>
            <input
              id="prop-possession"
              type="text"
              value={possessionStatus}
              onChange={(e) => setPossessionStatus(e.target.value)}
              placeholder="e.g. Ready to Move / Dec 2027"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="prop-facing"
              className="block text-xs font-medium text-stone-700"
            >
              Facing
            </label>
            <input
              id="prop-facing"
              type="text"
              value={facing}
              onChange={(e) => setFacing(e.target.value)}
              placeholder="e.g. North-East / East"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="prop-floor"
              className="block text-xs font-medium text-stone-700"
            >
              Floor Number
            </label>
            <input
              id="prop-floor"
              type="text"
              value={floorNumber}
              onChange={(e) => setFloorNumber(e.target.value)}
              placeholder="e.g. 4th / Ground"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="prop-total-floors"
              className="block text-xs font-medium text-stone-700"
            >
              Total Floors
            </label>
            <input
              id="prop-total-floors"
              type="number"
              min={0}
              max={200}
              value={totalFloors}
              onChange={(e) => setTotalFloors(e.target.value)}
              placeholder="e.g. 14"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="prop-parking"
              className="block text-xs font-medium text-stone-700"
            >
              Parking
            </label>
            <input
              id="prop-parking"
              type="text"
              value={parkingSpaces}
              onChange={(e) => setParkingSpaces(e.target.value)}
              placeholder="e.g. 2 Covered"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="prop-age"
              className="block text-xs font-medium text-stone-700"
            >
              Property Age
            </label>
            <input
              id="prop-age"
              type="text"
              value={propertyAge}
              onChange={(e) => setPropertyAge(e.target.value)}
              placeholder="e.g. New Launch / 2 Years"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="prop-rera"
              className="block text-xs font-medium text-stone-700"
            >
              RERA Registration ID
            </label>
            <input
              id="prop-rera"
              type="text"
              value={reraId}
              onChange={(e) => setReraId(e.target.value)}
              placeholder="e.g. PRM/KA/RERA/..."
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prop-brochure"
              className="block text-xs font-medium text-stone-700"
            >
              Brochure / Floor Plan URL (Optional)
            </label>
            <input
              id="prop-brochure"
              type="url"
              value={brochureUrl}
              onChange={(e) => setBrochureUrl(e.target.value)}
              placeholder="https://example.com/brochure.pdf"
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="prop-highlights"
              className="block text-xs font-medium text-stone-700"
            >
              Key Highlights (One per line, Optional)
            </label>
            <textarea
              id="prop-highlights"
              rows={3}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              placeholder={"Corner unit with park view\n5 min from Metro Station\nZero brokerage direct builder price"}
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Location */}
      <div className="space-y-5 border-t border-stone-200 pt-6">
        <h2 className="font-serif text-2xl font-semibold text-stone-900">
          Location
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prop-city"
              className="block text-xs font-medium text-stone-700"
            >
              City <span className="text-terracotta-600">*</span>
            </label>
            <select
              id="prop-city"
              required
              value={cityId}
              onChange={(e) => {
                setCityId(e.target.value);
                setLocalityId("");
              }}
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            >
              <option value="">Select city</option>
              {cities.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prop-locality"
              className="block text-xs font-medium text-stone-700"
            >
              Locality <span className="text-terracotta-600">*</span>
            </label>
            <select
              id="prop-locality"
              required
              disabled={!cityId}
              value={localityId}
              onChange={(e) => setLocalityId(e.target.value)}
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white disabled:bg-stone-100"
            >
              <option value="">
                {cityId ? "Select locality" : "Choose a city first"}
              </option>
              {localities.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isEnabled("addressLine", true) && (
          <div>
            <label
              htmlFor="prop-address"
              className="block text-xs font-medium text-stone-700"
            >
              {getRule("addressLine")?.label || "Street / Landmark Address (Optional)"}{" "}
              {isRequired("addressLine", false) && (
                <span className="text-terracotta-600">*</span>
              )}
            </label>
            <input
              id="prop-address"
              type="text"
              required={isRequired("addressLine", false)}
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder={
                getRule("addressLine")?.placeholder ||
                "Street name, phase, or nearby landmark"
              }
              className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 focus:border-forest-700 focus:bg-white"
            />
            {isEnabled("showAddressPublicly", true) && (
              <label className="mt-2.5 inline-flex items-center gap-2 text-xs text-stone-600">
                <input
                  type="checkbox"
                  checked={showAddressPublicly}
                  onChange={(e) => setShowAddressPublicly(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 text-forest-700"
                />
                <span>
                  {getRule("showAddressPublicly")?.label ||
                    "Show street address line on public property details page"}
                </span>
              </label>
            )}
          </div>
        )}
      </div>

      {/* Images */}
      <div className="space-y-4 border-t border-stone-200 pt-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              Property Images
            </h2>
            <p className="text-xs text-stone-500">
              {imageRules.minImages > 0
                ? `Minimum ${imageRules.minImages}, up to `
                : "Upload up to "}
              {maxImagesLimit}{" "}
              {Array.from(allowedImageTypes)
                .map((t) => t.replace("image/", "").toUpperCase())
                .join(", ")}{" "}
              images (max {imageRules.maxFileSizeMb} MB each
              {imageRules.recommendedDimensions
                ? `, recommended ${imageRules.recommendedDimensions}`
                : ""}
              ). The first image appears as the primary card photo.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-stone-300 bg-stone-50 px-4 py-2 text-xs font-semibold text-stone-900 hover:bg-stone-100">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{uploading ? "Uploading..." : "Select Images"}</span>
            <input
              type="file"
              accept={`${Array.from(allowedImageTypes).join(",")},image/heic,image/heif,.heic,.heif`}
              multiple
              disabled={uploading || images.length >= maxImagesLimit}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((img, idx) => (
              <div
                key={(img.uploadId || img.url) + idx}
                className="rounded border border-stone-200 bg-stone-50 p-3"
              >
                <div className="relative aspect-[16/10] overflow-hidden rounded bg-stone-200">
                  <SafePropertyImage
                    src={img.url}
                    alt={img.alt || `Property image ${idx + 1}`}
                    className="absolute inset-0 h-full w-full object-cover"
                    fallbackLabel="Image unavailable"
                  />
                  {idx === 0 && (
                    <span className="absolute top-2 left-2 rounded bg-stone-900/80 px-2 py-0.5 text-[10px] font-medium text-stone-50">
                      Primary
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={img.alt}
                  onChange={(e) => {
                    const val = e.target.value;
                    setImages((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, alt: val } : item
                      )
                    );
                  }}
                  placeholder="Optional caption / alt text"
                  className="mt-2 w-full rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900"
                />
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveImage(idx, -1)}
                      aria-label="Move image left"
                      className="rounded border border-stone-300 bg-white p-1 text-stone-700 hover:bg-stone-100 disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => handleMoveImage(idx, 1)}
                      aria-label="Move image right"
                      className="rounded border border-stone-300 bg-white p-1 text-stone-700 hover:bg-stone-100 disabled:opacity-40"
                    >
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    aria-label="Remove image"
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Property Videos (Upload MP4/WebM or External Links) */}
      <div className="space-y-4 border-t border-stone-200 pt-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              Property Videos
            </h2>
            <p className="text-xs text-stone-500">
              Add up to 5 walkthrough videos — upload MP4/WebM files (max 30 MB
              each) or paste YouTube / Vimeo / video links.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-stone-300 bg-stone-50 px-4 py-2 text-xs font-semibold text-stone-900 hover:bg-stone-100">
            {uploadingVideo ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Film className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{uploadingVideo ? "Uploading Video..." : "Upload MP4 / WebM"}</span>
            <input
              type="file"
              accept="video/mp4,video/webm"
              multiple
              disabled={uploadingVideo || videos.length >= 5}
              onChange={handleVideoFileChange}
              className="sr-only"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 rounded border border-stone-200 bg-stone-50/70 p-3 sm:grid-cols-12">
          <input
            type="url"
            value={videoLinkInput}
            onChange={(e) => setVideoLinkInput(e.target.value)}
            placeholder="Paste YouTube, Vimeo, or direct MP4 URL (https://...)"
            className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 sm:col-span-6"
          />
          <input
            type="text"
            value={videoLinkTitle}
            onChange={(e) => setVideoLinkTitle(e.target.value)}
            placeholder="Optional video title (e.g. Walkthrough Tour)"
            className="rounded border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 sm:col-span-4"
          />
          <button
            type="button"
            disabled={videos.length >= 5 || !videoLinkInput.trim()}
            onClick={handleAddVideoLink}
            className="inline-flex items-center justify-center gap-1 rounded bg-stone-900 px-3 py-2 text-xs font-medium text-stone-50 hover:bg-stone-800 disabled:opacity-50 sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Link</span>
          </button>
        </div>

        {videos.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {videos.map((vid, idx) => (
              <div
                key={(vid.uploadId || vid.url) + idx}
                className="rounded border border-stone-200 bg-stone-50 p-3 space-y-2"
              >
                {vid.kind === "upload" ? (
                  <video
                    src={vid.url}
                    controls
                    playsInline
                    preload="metadata"
                    className="aspect-video w-full rounded bg-stone-900"
                  />
                ) : (
                  <div className="flex items-center gap-2 rounded border border-stone-200 bg-white px-3 py-2.5 text-xs text-stone-700">
                    <Link2 className="h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
                    <span className="truncate">{vid.url}</span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={vid.title || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVideos((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, title: val } : item
                        )
                      );
                    }}
                    placeholder="Video title (optional)"
                    className="flex-1 rounded border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveVideo(idx)}
                    aria-label="Remove video"
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Admin Controls (when used inside /admin) */}
      {mode === "admin" && (
        <div className="space-y-4 border-t border-stone-200 pt-6">
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            KulMitra Publishing Controls
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {!isEdit && (
              <div>
                <label
                  htmlFor="admin-init-status"
                  className="block text-xs font-medium text-stone-700"
                >
                  Initial Status
                </label>
                <select
                  id="admin-init-status"
                  value={adminStatus}
                  onChange={(e) =>
                    setAdminStatus(
                      e.target.value as "published" | "pending" | "inactive"
                    )
                  }
                  className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900"
                >
                  <option value="published">Published immediately</option>
                  <option value="inactive">Inactive (Draft)</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
            )}

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-stone-800">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 text-forest-700"
                />
                <span>Feature on Homepage</span>
              </label>
            </div>

            <div>
              <label
                htmlFor="admin-feat-order"
                className="block text-xs font-medium text-stone-700"
              >
                Featured Priority Order
              </label>
              <input
                id="admin-feat-order"
                type="number"
                min={0}
                value={featuredOrder}
                onChange={(e) => setFeaturedOrder(e.target.value)}
                className="mt-1.5 w-full rounded border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900"
              />
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded border border-forest-200 bg-forest-50 p-3.5 text-sm text-forest-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-200 pt-6">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting || uploading || uploadingVideo}
          className="inline-flex items-center gap-2 rounded bg-forest-700 px-6 py-2.5 text-sm font-medium text-stone-50 transition-colors hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {submitting
              ? "Saving..."
              : isEdit
                ? "Save Changes"
                : mode === "admin"
                  ? "Create KulMitra Property"
                  : listOnMarketplace
                    ? "Submit & Generate Share Link"
                    : "Save & Generate Share Link"}
          </span>
        </button>
      </div>
    </form>
  );
}
