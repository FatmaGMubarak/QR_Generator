import { useEffect, useMemo, useRef, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import Select from "react-select";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { HiChevronDown } from "react-icons/hi";
import { RiDeleteBin5Fill } from "react-icons/ri";
import {
  FaFacebook,
  FaInstagram,
  FaTiktok,
  FaWhatsapp,
  FaPhoneAlt,
  FaLongArrowAltLeft,
} from "react-icons/fa";
import {
  MdEmail,
  MdLocationOn,
  MdStorefront,
  MdCategory,
  MdPerson,
  MdImage,
  MdRestaurantMenu,
  MdShare,
  MdErrorOutline,
  MdUndo,
  MdPhotoCamera,
  MdAccountBalanceWallet,
  MdLink,
} from "react-icons/md";

import { useUserOptions } from "../../context/UserOptionsContext";
import { createProfile } from "../../store/reducers/profileSlice";
import { fetchCategories } from "../../store/reducers/categorySlice.js";
import { fetchUsers } from "../../store/reducers/auth/authSlice.js";
import notify from "../../hooks/Notifications";
import MenuUploader from "./MenuUploader";

const MENU_FIELD = "menu";
const MAX_MENU_PDF_SIZE = 5 * 1024 * 1024;
const MAX_IMAGE_DIM = 1200;

const SECTION_FIELDS = {
  media: [],
  personal: ["name", "email", "address", "phoneNumber", "bio"],
  menu: [],
  social: [
    "facebookURL",
    "instagramURL",
    "tiktokURL",
    "whatsappNumber",
    "walletLink",
    "instaLink",
  ],
};

const optionalMatch = (regex, message) =>
  Yup.string().matches(regex, {
    message,
    excludeEmptyString: true,
  });

const validationSchema = Yup.object({
  name: Yup.string()
    .min(2, "*برجاء كتابة اسم أطول")
    .max(50, "*برجاء كتابة اسم أقصر")
    .required("يجب كتابة اسم المنشأة"),

  bio: Yup.string()
    .min(2, "* برجاء كتابة نبذة أطول")
    .max(500, "*برجاء كتابة نبذة أقصر"),

  email: Yup.string()
    .email("* برجاء إدخال بريد إلكتروني صحيح")
    .test("valid-email", "* برجاء إدخال بريد إلكتروني حقيقي", (value) => {
      if (!value) return true;

      const blocked = [
        "anonymous",
        "anon",
        "test",
        "example",
        "none",
        "noemail",
        "no-email",
        "null",
        "undefined",
      ];

      return !blocked.includes(value.split("@")[0].toLowerCase());
    }),

  address: Yup.string()
    .min(5, "* برجاء كتابة موقع صحيح")
    .max(200, "* برجاء كتابة موقع أقصر")
    .required("* العنوان مطلوب"),

  phoneNumber: optionalMatch(
    /^(?:0|20|\+20)(?:1[0125][0-9]{8}|[2-9][0-9]{7,8})$/,
    "برجاء إدخال رقم هاتف مصري صحيح",
  ),

  facebookURL: optionalMatch(
    /^(?:https?:\/\/)?(?:www\.|m\.)?(?:facebook\.com|fb\.com)\/.+$/i,
    "برجاء إدخال عنوان صفحة فيسبوك صحيحة.",
  ),

  instagramURL: optionalMatch(
    /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/[a-zA-Z0-9_.]+\/?(?:\?.*)?$/i,
    "برجاء إدخال عنوان صفحة انستجرام صحيحة.",
  ),

  tiktokURL: optionalMatch(
    /^(?:https?:\/\/)?(?:www\.)?tiktok\.com\/.+$/i,
    "برجاء إدخال عنوان صفحة تيك توك صحيحة.",
  ),

  whatsappNumber: optionalMatch(
    /^(?:\+?20|0)?1[0125][0-9]{8}$/,
    "برجاء ادخال رقم واتساب مصري صحيح (مثال: 01096890544)",
  ),
  walletLink: Yup.string()
    .trim()
    .url("برجاء إدخال رابط محفظة صحيح يبدأ بـ https://"),

  instaLink: Yup.string()
    .trim()
    .url("برجاء إدخال رابط انستاباي صحيح يبدأ بـ https://"),
});

const isValidValue = (key, value) => {
  try {
    validationSchema.validateSyncAt(key, { [key]: value });
    return true;
  } catch {
    return false;
  }
};

const slugify = (value = "") =>
  value.toLocaleLowerCase().trim().replace(/\s+/g, "-");

const readAsDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const dataUrlToFile = async (dataUrl, baseName) => {
  const blob = await (await fetch(dataUrl)).blob();
  const ext = blob.type === "image/png" ? "png" : "jpg";

  return new File([blob], `${baseName}.${ext}`, { type: blob.type });
};

// Resizes + compresses so it fits in sessionStorage (~5MB limit).
const prepareImage = async (file, baseName) => {
  const img = await loadImage(await readAsDataUrl(file));
  const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(img.width, img.height));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

  const type = file.type === "image/png" ? "image/png" : "image/jpeg";
  const dataUrl = canvas.toDataURL(type, 0.82);

  return { dataUrl, file: await dataUrlToFile(dataUrl, baseName) };
};

const safeSetItem = (key, value) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
  }
};

const buildWaUrl = (value = "") => {
  let clean = value.replace(/\s+/g, "").replace("+", "");

  if (clean.startsWith("01")) {
    clean = "20" + clean.substring(1);
  } else if (clean.startsWith("1")) {
    clean = "20" + clean;
  }

  return `https://wa.me/${clean}`;
};

const getMenuPdfUrl = (profile) => {
  const candidates = [
    profile?.menu_url,
    profile?.menuUrl,
    profile?.menuURL,
    typeof profile?.menu === "string" ? profile.menu : "",
  ];

  return (
    candidates.find(
      (value) => typeof value === "string" && value.trim() !== "",
    ) || ""
  );
};

const extractMessages = (err) => {
  const out = [];

  const walk = (value) => {
    if (!value) return;

    if (typeof value === "string") {
      out.push(value.trim());
    } else if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (typeof value === "object") {
      Object.values(value).forEach(walk);
    }
  };

  walk(err?.response?.data?.message ?? err?.message);

  const unique = [...new Set(out.filter(Boolean))];

  return unique.length ? unique : ["حدث خطأ ما"];
};

const BLANK_VALUES = {
  name: "",
  activity: null,
  bio: "",
  email: "",
  address: "",
  phoneNumber: "",
  facebookURL: "",
  instagramURL: "",
  tiktokURL: "",
  whatsappNumber: "",
  walletLink: "",
  instaLink: "",
  logoURL: "",
  coverURL: "",
  menuPdfUrl: "",
};

const BLANK_PROFILE = {
  name: "",
  clientName: "",
  activity: "",
  userName: "",
  bio: "",
  email: "",
  address: "",
  menu: null,
  menuUrl: "",
  phoneNumber: "",
  facebookURL: "",
  instagramURL: "",
  tiktokURL: "",
  whatsappNumber: "",
  whatsappURL: "",
  walletLink: "",
  instaLink: "",
  logoURL: "",
  coverURL: "",
};

const selectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: state.isFocused ? "#fff" : "#F8FAFC",
    borderColor: state.isFocused ? "#a53860" : "#CBD5E1",
    boxShadow: state.isFocused ? "0 0 0 4px rgba(165,56,96,0.1)" : "none",
    fontWeight: 500,
    cursor: "pointer",
    "&:hover": { borderColor: "#a53860" },
  }),

  placeholder: (base) => ({
    ...base,
    color: "#94A3B8",
  }),

  option: (base, state) => ({
    ...base,
    cursor: "pointer",
    fontWeight: 500,
    color: state.isSelected ? "#fff" : "#1E293B",
    backgroundColor: state.isSelected
      ? "#a53860"
      : state.isFocused
        ? "rgba(165,56,96,0.08)"
        : "#fff",
  }),

  menu: (base) => ({
    ...base,
    borderRadius: 12,
    overflow: "hidden",
    zIndex: 30,
  }),
};

function Section({
  icon: Icon,
  title,
  subtitle,
  open,
  onToggle,
  errorCount,
  children,
}) {
  return (
    <section className="w-full bg-white rounded-3xl border border-[#E2E8F0] shadow-xl shadow-[#a53860]/5 overflow-hidden transition-colors duration-300 hover:border-[#a53860]/40">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-x-4 px-5 md:px-6 py-5 bg-[#F8FAFC] hover:bg-[#F1F5F9] transition-colors text-right"
      >
        <div className="flex items-center gap-x-4 min-w-0">
          <span className="relative w-11 h-11 shrink-0 rounded-2xl bg-[#a53860]/10 text-[#a53860] flex items-center justify-center">
            <Icon size={22} />
          </span>

          <div className="min-w-0">
            <h2 className="font-extrabold text-base md:text-lg text-[#1E293B]">
              {title}
            </h2>

            {subtitle && (
              <p className="text-xs text-[#94A3B8] font-medium mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-x-3 shrink-0">
          {errorCount > 0 && (
            <span className="text-xs font-bold bg-red-50 text-red-600 border border-red-200 px-2.5 py-1 rounded-full">
              {errorCount} {errorCount === 1 ? "خطأ" : "أخطاء"}
            </span>
          )}

          <HiChevronDown
            className={`text-2xl text-[#64748B] transition-transform duration-300 ${
              open ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      <div
        aria-hidden={!open}
        className={`grid transition-all duration-300 ease-in-out ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="p-5 md:p-6 border-t border-[#E2E8F0]">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

function TextField({
  id,
  label,
  icon: Icon,
  error,
  touched,
  hint,
  action,
  required,
  multiline,
  className = "",
  value = "",
  maxLength,
  ...rest
}) {
  const showError = Boolean(error && touched);
  const Tag = multiline ? "textarea" : "input";

  const base =
    "w-full bg-[#F8FAFC] border text-[#1E293B] text-sm md:text-base font-medium rounded-xl py-3.5 placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:ring-4 transition-all duration-300";

  const state = showError
    ? "border-red-400 focus:border-red-500 focus:ring-red-500/10"
    : "border-[#CBD5E1] focus:border-[#a53860] focus:ring-[#a53860]/10";

  return (
    <div className="w-full" data-error={showError ? "true" : undefined}>
      <div className="flex items-center justify-between mb-2 min-h-5">
        <label
          htmlFor={id}
          className="block text-sm font-bold text-[#475569] mr-1"
        >
          {label}
          {required && <span className="text-red-500 mr-1">*</span>}
        </label>

        <div className="flex items-center gap-x-3">
          {maxLength && (
            <span
              className={`text-xs font-bold ${
                value.length > maxLength ? "text-red-500" : "text-slate-400"
              }`}
            >
              {value.length} / {maxLength}
            </span>
          )}

          {action}
        </div>
      </div>

      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className={`absolute right-4 text-slate-400 pointer-events-none ${
              multiline ? "top-4" : "top-1/2 -translate-y-1/2"
            }`}
          />
        )}

        <Tag
          id={id}
          name={id}
          value={value}
          rows={multiline ? 4 : undefined}
          aria-invalid={showError}
          className={`${base} ${state} ${Icon ? "pr-12 pl-4" : "px-4"} ${
            multiline ? "resize-none leading-relaxed" : ""
          } ${className}`}
          {...rest}
        />
      </div>

      {showError ? (
        <p className="flex items-center gap-x-1 text-red-500 text-xs font-bold mt-1.5 mr-1">
          <MdErrorOutline size={14} />
          {error}
        </p>
      ) : (
        hint && (
          <p className="text-xs text-[#94A3B8] font-medium mt-1.5 mr-1">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function ImageUploadCard({ label, hint, url, onPick, onRemove, variant }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const isCover = variant === "cover";

  const handleFile = (file) => {
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/jpg"].includes(file.type)) {
      setError("صيغة الملف غير مدعومة (JPG أو PNG فقط)");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("الحد الأقصى لحجم الصورة هو 10 ميجابايت");
      return;
    }

    setError("");
    onPick(file);
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2 min-h-5">
        <span className="text-sm font-bold text-[#475569] mr-1">{label}</span>

        {url && (
          <button
            type="button"
            onClick={() => {
              setError("");
              onRemove();
            }}
            className="flex justify-center items-center font-semibold gap-x-2 cursor-pointer bg-[#fa518f] hover:bg-[#fa518f]/75 text-white px-3 py-2 rounded-xl text-xs"
          >
            إزالة
            <RiDeleteBin5Fill />
          </button>
        )}
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`relative group/img w-full h-44 border-2 border-dashed rounded-2xl overflow-hidden flex items-center justify-center cursor-pointer transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-[#a53860]/10 ${
          dragging
            ? "border-[#a53860] bg-[#a53860]/5"
            : "border-[#CBD5E1] bg-white hover:border-[#a53860] hover:bg-[#F8FAFC]"
        }`}
      >
        {url ? (
          <>
            <img
              src={url}
              alt={label}
              className={`w-full h-full ${
                isCover ? "object-cover" : "object-contain p-3"
              }`}
            />

            <div className="absolute inset-0 bg-[#1E293B]/55 opacity-0 group-hover/img:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-y-1 text-white">
              <MdPhotoCamera size={26} />
              <span className="text-sm font-bold">تغيير الصورة</span>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center text-center px-4">
            <div className="p-4 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] mb-3 group-hover/img:scale-110 transition-transform">
              <MdImage className="text-2xl text-[#64748B] group-hover/img:text-[#a53860] transition-colors" />
            </div>

            <p className="text-[#334155] font-bold text-sm group-hover/img:text-[#a53860] transition-colors">
              اضغط أو اسحب الصورة هنا
            </p>

            <p className="text-xs text-[#94A3B8] mt-1 font-medium">{hint}</p>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {error && (
        <p className="flex items-center gap-x-1 text-red-500 text-xs font-bold mt-1.5 mr-1">
          <MdErrorOutline size={14} />
          {error}
        </p>
      )}
    </div>
  );
}

export default function UserInformation() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const role = useSelector((state) => state?.auth?.role);
  const users = useSelector((state) => state?.auth?.users);
  const categories = useSelector((state) => state?.category?.categories);
  const loadingProfile = useSelector((state) => state?.profile?.loading);

const {
    profile,
    qrProfile,
    setLogoURL,
    setCoverURL,
    setName,
    setClientName,
    setActivity,
    setBio,
    setEmail,
    setAddress,
    setMenu,
    setPhoneNumber,
    setFacebookURL,
    setInstagramURL,
    setTiktokURL,
    setWhatsappURL,
    setWhatsappNumber,
    setWalletLink,
    setInstaLink, 
    setProfile,
    setQrProfile,
    setErrors,
    setHasErrors,
    setResetForm,
    setMenuPreviewUrl,
    setQrValue,
  } = useUserOptions();

  const [selectedUser, setSelectedUser] = useState(null);

  // Raw File objects live OUTSIDE Formik. Formik is only used for text values,
  // so a re-initialization can never wipe the selected files.
  const [logoFile, setLogoFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [menuFile, setMenuFile] = useState(null);

  const [openSections, setOpenSections] = useState({
    media: true,
    personal: true,
    menu: true,
    social: true,
  });

  const userOptions = useMemo(
    () =>
      users?.map((user) => ({
        value: user?.id,
        label: `${user?.name} - ${user?.phone}`,
      })) || [],
    [users],
  );

  const options = useMemo(
    () =>
      categories?.map((category) => ({
        value: category?.id,
        label: category?.name,
      })) || [],
    [categories],
  );

  // True when the previous visit ended with a successful submit. In that case
  // the form must start blank instead of restoring the old draft.
  const [wasSubmitted] = useState(
    () => sessionStorage.getItem("profileSubmitted") === "true",
  );

  const [draft] = useState(() => (wasSubmitted ? {} : profile));

  // Computed once, from whatever the context/session already holds on mount.
  const [initialValues] = useState(() => ({
    name: draft?.name || "",
    activity: draft?.activity || null,
    bio: draft?.bio || "",
    email: draft?.email || "",
    address: draft?.address || "",
    phoneNumber: draft?.phoneNumber || "",
    facebookURL: draft?.facebookURL || "",
    instagramURL: draft?.instagramURL || "",
    tiktokURL: draft?.tiktokURL || "",
    whatsappNumber: draft?.whatsappNumber || "",
    logoURL: draft?.logoURL || "",
    coverURL: draft?.coverURL || "",
    menuPdfUrl: getMenuPdfUrl(draft),
    walletLink: draft?.walletLink || "",
    instaLink: draft?.instaLink || "",
  }));

  const formik = useFormik({
    initialValues,
    // IMPORTANT: must stay false. `profile` changes on every keystroke
    // (setProfile), and reinitializing would reset the form each time.
    enableReinitialize: false,
    validationSchema,
    onSubmit: submitProfilePage,
  });

  const v = formik.values;
  const saving = Boolean(loadingProfile || formik.isSubmitting);

  async function submitProfilePage(values) {
    try {
      const profileData = new FormData();

      profileData.append("name", values.name);

      if (values.activity?.value) {
        profileData.append("activity_id", values.activity.value);
      }

      if (role === "admin" && selectedUser?.id) {
        profileData.append("user_id", selectedUser.id);
      }

      profileData.append("about_us", values.bio);
      profileData.append("email", values.email);
      profileData.append("address", values.address);
      profileData.append("phone", values.phoneNumber);
      profileData.append("facebook", values.facebookURL);
      profileData.append("instagram", values.instagramURL);
      profileData.append("tiktok", values.tiktokURL);
      profileData.append("whatsapp", values.whatsappNumber);
      profileData.append("walletLink", values.walletLink);
      profileData.append("instaLink", values.instaLink);

      if (logoFile instanceof File) {
        profileData.append("logo", logoFile);
      }

      if (coverFile instanceof File) {
        profileData.append("cover", coverFile);
      }

      if (menuFile instanceof File) {
        profileData.append(MENU_FIELD, menuFile);
      }

      // Debug: uncomment to inspect what is really being sent.
      // for (const [k, val] of profileData.entries()) console.log(k, val);

      const response = await dispatch(createProfile(profileData)).unwrap();

      if (response) {
        const qrUrl = `https://linkaty.online/${response?.slug}`;
        const returnedMenuUrl = getMenuPdfUrl(response);

        setQrValue(qrUrl);

        setProfile((prev) => ({
          ...prev,
          qrValue: qrUrl,
          ...(returnedMenuUrl
            ? {
                menuUrl: returnedMenuUrl,
                menu: returnedMenuUrl,
              }
            : {}),
        }));

        // qrProfile must also carry the QR value (it was only set on profile).
        setQrProfile((prev) => ({
          ...prev,
          qrValue: qrUrl,
          ...(returnedMenuUrl
            ? {
                menuUrl: returnedMenuUrl,
                menu: returnedMenuUrl,
              }
            : {}),
        }));

        // Next time the form mounts it starts blank (qrValue is kept).
        sessionStorage.setItem("profileSubmitted", "true");

        notify(response?.message || "تم إنشاء الصفحة بنجاح", "success");

        navigate("/home");
      }
    } catch (err) {
      extractMessages(err).forEach((message) => notify(message, "error"));
    }
  }

  useEffect(() => {
    dispatch(fetchCategories());

    if (role === "admin") {
      dispatch(fetchUsers());
    }
  }, [dispatch, role]);
  useEffect(() => {
    (async () => {
      try {
        if (initialValues.logoURL?.startsWith("data:")) {
          setLogoFile(await dataUrlToFile(initialValues.logoURL, "logo"));
          setLogoURL(initialValues.logoURL);
        }

        if (initialValues.coverURL?.startsWith("data:")) {
          setCoverFile(await dataUrlToFile(initialValues.coverURL, "cover"));
          setCoverURL(initialValues.coverURL);
        }
      } catch {
        /* ignore */
      }
    })();
  }, []);

  useEffect(() => {
    safeSetItem("profileCreated", JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    safeSetItem("QR Profile", JSON.stringify(qrProfile));
  }, [qrProfile]);

  useEffect(() => {
    setHasErrors(Object.keys(formik.errors).length > 0);
    setErrors(formik.errors);
  }, [formik.errors, setErrors, setHasErrors]);

  useEffect(() => {
    setResetForm(() => formik.resetForm);

    return () => setResetForm(null);
  }, [setResetForm, formik.resetForm]);

  const contextSetters = {
    name: setName,
    bio: setBio,
    email: setEmail,
    address: setAddress,
    phoneNumber: setPhoneNumber,
    facebookURL: setFacebookURL,
    instagramURL: setInstagramURL,
    tiktokURL: setTiktokURL,
    ...(typeof setWalletLink === "function" ? { walletLink: setWalletLink } : {}),
    ...(typeof setInstaLink === "function" ? { instaLink: setInstaLink } : {}),
  };

  const PUSH_ALWAYS = ["name", "email", "address"];

  const handleText = (key) => (e) => {
    const value = e.target.value;

    formik.setFieldValue(key, value);
    contextSetters[key]?.(value);

    const patch = {
      [key]: value,
      ...(key === "name" ? { userName: slugify(value) } : {}),
    };

    setProfile((prev) => ({
      ...prev,
      ...patch,
    }));

    const valid = PUSH_ALWAYS.includes(key) || isValidValue(key, value);

    setQrProfile((prev) => ({
      ...prev,
      ...(valid ? patch : { [key]: "" }),
    }));
  };

  const applyWhatsapp = (value) => {
    formik.setFieldValue("whatsappNumber", value);
    setWhatsappNumber(value);

    const url = value.trim() ? buildWaUrl(value) : "";

    setWhatsappURL(url);

    setProfile((prev) => ({
      ...prev,
      whatsappNumber: value,
      whatsappURL: url,
    }));

    const valid = !value || isValidValue("whatsappNumber", value);

    setQrProfile((prev) => ({
      ...prev,
      whatsappNumber: valid ? value : "",
      whatsappURL: valid ? url : "",
    }));
  };

  const handleActivity = (option) => {
    formik.setFieldValue("activity", option);
    setActivity(option);

    setProfile((prev) => ({
      ...prev,
      activity: option,
    }));

    setQrProfile((prev) => ({
      ...prev,
      activity: option,
    }));
  };

  const handleClient = (option) => {
    if (!option) {
      setSelectedUser(null);
      setClientName("");
      return;
    }

    const user = users?.find((item) => item?.id === option.value);

    setSelectedUser(user || null);
    setClientName(user?.name || "");

    setProfile((prev) => ({
      ...prev,
      clientName: user?.name,
    }));

    setQrProfile((prev) => ({
      ...prev,
      clientName: user?.name,
    }));
  };

  // Images are stored as compressed data URLs (not blob: URLs) so they
  // survive a page refresh through the sessionStorage effects above.
  const pickImage = (kind) => async (file) => {
    const isLogo = kind === "logo";
    const urlKey = isLogo ? "logoURL" : "coverURL";

    try {
      const { dataUrl, file: prepared } = await prepareImage(
        file,
        isLogo ? "logo" : "cover",
      );

      // Keep the real File in state, not in Formik.
      if (isLogo) setLogoFile(prepared);
      else setCoverFile(prepared);

      formik.setFieldValue(urlKey, dataUrl);

      (isLogo ? setLogoURL : setCoverURL)(dataUrl);

      setProfile((prev) => ({
        ...prev,
        [urlKey]: dataUrl,
      }));

      setQrProfile((prev) => ({
        ...prev,
        [urlKey]: dataUrl,
      }));
    } catch {
      notify("تعذر قراءة الصورة، حاول مرة أخرى", "error");
    }
  };

  const removeImage = (kind) => () => {
    const isLogo = kind === "logo";
    const urlKey = isLogo ? "logoURL" : "coverURL";
    const oldUrl = v[urlKey];

    if (oldUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(oldUrl);
    }

    if (isLogo) setLogoFile(null);
    else setCoverFile(null);

    formik.setFieldValue(urlKey, "");

    (isLogo ? setLogoURL : setCoverURL)("");

    setProfile((prev) => ({
      ...prev,
      [urlKey]: "",
    }));

    setQrProfile((prev) => ({
      ...prev,
      [urlKey]: "",
    }));
  };

  // Selecting a new PDF replaces the current PDF in the form.
  const handleMenuChange = (file) => {
    setMenuFile(file || null);

    if (file) {
      formik.setFieldValue("menuPdfUrl", "");
    }

    // Keep compatibility with the existing context API.
    setMenuPreviewUrl([]);

    setMenu(file || null);

    setProfile((prev) => ({
      ...prev,
      menuUrl: file ? "" : prev?.menuUrl || "",
      menu: file || prev?.menu || null,
    }));

    setQrProfile((prev) => ({
      ...prev,
      menuUrl: file ? "" : prev?.menuUrl || "",
      menu: file || prev?.menu || null,
    }));
  };

  const removeMenuPdf = () => {
    setMenuFile(null);
    formik.setFieldValue("menuPdfUrl", "");

    setMenuPreviewUrl([]);
    setMenu(null);

    setProfile((prev) => ({
      ...prev,
      menuUrl: "",
      menu_url: "",
      menuURL: "",
      menu: null,
    }));

    setQrProfile((prev) => ({
      ...prev,
      menuUrl: "",
      menu_url: "",
      menuURL: "",
      menu: null,
    }));
  };

  // Clears the draft held in the context but KEEPS the submitted qrValue.
  const clearContextDraft = () => {
    setProfile((prev) => ({ ...BLANK_PROFILE, qrValue: prev?.qrValue }));
    setQrProfile((prev) => ({ ...BLANK_PROFILE, qrValue: prev?.qrValue }));

    setName("");
    setClientName("");
    setActivity("");
    setBio("");
    setEmail("");
    setAddress("");
    setMenu(null);
    setMenuPreviewUrl([]);
    setPhoneNumber("");
    setFacebookURL("");
    setInstagramURL("");
    setTiktokURL("");
    setWhatsappNumber("");
    setWhatsappURL("");
    setLogoURL("");
    setCoverURL("");
  };

  // Returning to the form after a successful submit: start from a blank form.
  useEffect(() => {
    if (!wasSubmitted) return;

    sessionStorage.removeItem("profileSubmitted");
    clearContextDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCancel = () => {
    [v.logoURL, v.coverURL].forEach((url) => {
      if (url?.startsWith("blob:")) {
        URL.revokeObjectURL(url);
      }
    });

    sessionStorage.removeItem("profileCreated");
    sessionStorage.removeItem("QR Profile");

    // Reset to blank values (not the stale initial ones).
    formik.resetForm({ values: BLANK_VALUES });

    setLogoFile(null);
    setCoverFile(null);
    setMenuFile(null);

    setHasErrors(false);
    setErrors({});

    setProfile({ ...BLANK_PROFILE });
    setQrProfile({ ...BLANK_PROFILE });

    setName("");
    setClientName("");
    setActivity("");
    setBio("");
    setEmail("");
    setAddress("");
    setMenu(null);
    setMenuPreviewUrl([]);
    setPhoneNumber("");
    setFacebookURL("");
    setInstagramURL("");
    setTiktokURL("");
    setWhatsappNumber("");
    setWhatsappURL("");
    setLogoURL("");
    setCoverURL("");
    setQrValue("");
    setSelectedUser(null);
  };

  const handleSave = async () => {
    const errors = await formik.validateForm();

    formik.setTouched(
      Object.keys(formik.values).reduce(
        (acc, key) => ({
          ...acc,
          [key]: true,
        }),
        {},
      ),
      false,
    );

    if (Object.keys(errors).length) {
      setOpenSections((prev) => {
        const next = { ...prev };

        Object.entries(SECTION_FIELDS).forEach(([section, fields]) => {
          if (fields.some((field) => errors[field])) {
            next[section] = true;
          }
        });

        return next;
      });

      notify("برجاء مراجعة الحقول المطلوبة", "error");

      setTimeout(() => {
        document.querySelector('[data-error="true"]')?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 200);

      return;
    }

    await formik.submitForm();
  };

  const toggleSection = (key) =>
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));

  const errorCount = (section) =>
    SECTION_FIELDS[section].filter(
      (key) => formik.errors[key] && formik.touched[key],
    ).length;

  const fieldProps = (key) => ({
    id: key,
    value: v[key],
    error: formik.errors[key],
    touched: formik.touched[key],
    onBlur: formik.handleBlur,
    onChange: handleText(key),
  });

  const socials = [
    {
      key: "facebookURL",
      label: "صفحة فيسبوك",
      icon: FaFacebook,
      placeholder: "https://facebook.com/username",
    },
    {
      key: "instagramURL",
      label: "صفحة انستجرام",
      icon: FaInstagram,
      placeholder: "https://instagram.com/username",
    },
    {
      key: "tiktokURL",
      label: "صفحة تيك توك",
      icon: FaTiktok,
      placeholder: "https://tiktok.com/@username",
    },
  ];

  return (
    <div className="pb-12 w-full text-[#1E293B] px-4 selection:bg-[#FFD600] selection:text-[#1E293B]">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleSave();
        }}
        className="w-full max-w-3xl mx-auto flex flex-col gap-y-6"
      >
        {/* Profile images */}

        <Section
          icon={MdImage}
          title="صور الصفحة"
          subtitle="اللوجو وصورة الغلاف"
          open={openSections.media}
          onToggle={() => toggleSection("media")}
          errorCount={errorCount("media")}
        >
          <div className="flex flex-col md:flex-row gap-6">
            <div className="w-full md:w-1/2">
              <ImageUploadCard
                label="صورة اللوجو"
                hint="JPG, PNG - يفضل مقاس مربع"
                variant="logo"
                url={v.logoURL}
                onPick={pickImage("logo")}
                onRemove={removeImage("logo")}
              />
            </div>

            <div className="w-full md:w-1/2">
              <ImageUploadCard
                label="صورة الغلاف"
                hint="JPG, PNG - يفضل مقاس أفقي"
                variant="cover"
                url={v.coverURL}
                onPick={pickImage("cover")}
                onRemove={removeImage("cover")}
              />
            </div>
          </div>
        </Section>

        {/* Basic information */}

        <Section
          icon={MdStorefront}
          title="البيانات الأساسية"
          subtitle="اسم المنشأة ووسائل الوصول إليك"
          open={openSections.personal}
          onToggle={() => toggleSection("personal")}
          errorCount={errorCount("personal")}
        >
          <div className="flex flex-col gap-y-5">
            <TextField
              {...fieldProps("name")}
              label="اسم المنشأة"
              icon={MdStorefront}
              required
              placeholder="اكتب اسم المنشأة هنا"
            />

            {role === "admin" && (
              <div className="w-full">
                <label className="flex items-center gap-x-2 text-sm font-bold text-[#475569] mb-2 mr-1">
                  <MdPerson size={16} className="text-slate-400" />
                  اسم العميل
                </label>

                <Select
                  options={userOptions}
                  styles={selectStyles}
                  value={
                    userOptions.find(
                      (option) => option.value === selectedUser?.id,
                    ) || null
                  }
                  placeholder="برجاء اختيار اسم العميل"
                  noOptionsMessage={() => "لا توجد نتائج"}
                  isClearable
                  onChange={handleClient}
                />
              </div>
            )}

            <div
              className="w-full"
              data-error={
                formik.errors.activity && formik.touched.activity
                  ? "true"
                  : undefined
              }
            >
              <label className="flex items-center gap-x-2 text-sm font-bold text-[#475569] mb-2 mr-1">
                <MdCategory size={16} className="text-slate-400" />
                نوع المنشأة
              </label>

              <Select
                inputId="activity"
                options={options}
                styles={selectStyles}
                value={v.activity}
                placeholder="اختر نوع المنشأة"
                noOptionsMessage={() => "لا توجد نتائج"}
                onChange={handleActivity}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <TextField
                {...fieldProps("phoneNumber")}
                label="رقم الهاتف"
                icon={FaPhoneAlt}
                type="tel"
                dir="ltr"
                className="text-left"
                placeholder="01012345678"
              />

              <TextField
                {...fieldProps("email")}
                label="البريد الإلكتروني"
                icon={MdEmail}
                type="email"
                dir="ltr"
                className="text-left"
                placeholder="example@email.com"
              />
            </div>

            <TextField
              {...fieldProps("address")}
              label="العنوان"
              icon={MdLocationOn}
              required
              placeholder="اكتب موقع المنشأة هنا"
            />

            <TextField
              {...fieldProps("bio")}
              label="نبذة عنك"
              multiline
              maxLength={500}
              placeholder="اكتب نبذة قصيرة عنك..."
            />
          </div>
        </Section>

        {/* PDF-only menu */}

        <Section
          icon={MdRestaurantMenu}
          title="قائمة الطعام"
          subtitle="ارفع ملف PDF واحد لقائمة الطعام"
          open={openSections.menu}
          onToggle={() => toggleSection("menu")}
          errorCount={errorCount("menu")}
        >
          <MenuUploader
            url={v.menuPdfUrl}
            file={menuFile}
            onChange={handleMenuChange}
            onRemove={removeMenuPdf}
            maxSize={MAX_MENU_PDF_SIZE}
          />
        </Section>

        {/* Social media */}

        <Section
          icon={MdShare}
          title="حسابات التواصل الاجتماعي"
          subtitle="وسائل الوصول لمنشأتك"
          open={openSections.social}
          onToggle={() => toggleSection("social")}
          errorCount={errorCount("social")}
        >
          <div className="flex flex-col gap-y-5">
            {socials.map(({ key, label, icon, placeholder }) => (
              <TextField
                key={key}
                {...fieldProps(key)}
                label={label}
                icon={icon}
                type="url"
                dir="ltr"
                className="text-left"
                placeholder={placeholder}
              />
            ))}

            <TextField
              id="whatsappNumber"
              value={v.whatsappNumber}
              error={formik.errors.whatsappNumber}
              touched={formik.touched.whatsappNumber}
              onBlur={formik.handleBlur}
              onChange={(e) => applyWhatsapp(e.target.value)}
              label="تواصل عبر واتساب"
              icon={FaWhatsapp}
              type="tel"
              dir="ltr"
              className="text-left"
              placeholder="01012345678"
              action={
                v.phoneNumber &&
                !formik.errors.phoneNumber &&
                v.phoneNumber !== v.whatsappNumber ? (
                  <button
                    type="button"
                    onClick={() => applyWhatsapp(v.phoneNumber)}
                    className="text-xs font-bold text-[#a53860] hover:underline"
                  >
                    استخدم رقم الهاتف
                  </button>
                ) : null
              }
            />

            <TextField
              {...fieldProps("walletLink")}
              label="رابط المحفظة"
              icon={MdAccountBalanceWallet}
              type="url"
              dir="ltr"
              className="text-left"
              placeholder="https://"
            />

            <TextField
              {...fieldProps("instaLink")}
              label="رابط انستاباي"
              icon={MdLink}
              type="url"
              dir="ltr"
              className="text-left"
              placeholder="https://ipn.eg/..."
            />
          </div>
        </Section>

        {/* Form actions */}

        <div className="sticky bottom-4 z-20">
          <div className="w-full flex flex-wrap items-center justify-between gap-3 bg-white/90 backdrop-blur border border-[#E2E8F0] rounded-2xl shadow-2xl shadow-[#a53860]/10 px-4 py-3">
            <div className="w-full flex justify-between items-center">
              <button
                type="submit"
                disabled={saving}
                className={`w-[60%] lg:w-[25%] flex justify-center items-center gap-x-3 ${
                  (qrProfile?.name || "").length === 0
                    ? "bg-[#fa518f]/75 cursor-not-allowed"
                    : "bg-[#fa518f] hover:bg-[#fa518f]/75"
                } bg-[length:200%_auto] hover:bg-right transition-all duration-500 px-4 py-3 text-white rounded-xl shadow-lg shadow-[#4c956c]/20 font-bold tracking-wide active:scale-95`}
              >
                {saving ? (
                  <span className="loader" />
                ) : (
                  <>
                    إنشاء الصفحة
                    <FaLongArrowAltLeft />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="w-[35%] lg:w-[20%] flex justify-center items-center gap-x-3 bg-gray-600 hover:bg-gray-600/75 bg-[length:200%_auto] hover:bg-right transition-all duration-500 px-4 py-3 text-white rounded-xl shadow-lg shadow-[#4c956c]/20 font-bold tracking-wide active:scale-95"
              >
                <MdUndo size={18} />
                إلغاء
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}