import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { FaFacebook, FaPhone, FaWallet } from "react-icons/fa";
import { BiLogoInstagramAlt } from "react-icons/bi";
import { SiTiktok } from "react-icons/si";
import { IoLogoWhatsapp } from "react-icons/io";
import {
  MdKeyboardDoubleArrowLeft,
  MdImageNotSupported,
  MdAccountBalanceWallet,
  MdLink,
} from "react-icons/md";
import { FaUserLarge } from "react-icons/fa6";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchGeneralProfileById,
  fetchProfileById,
} from "../store/reducers/profileSlice.js";
import { HomeIcon, Mail, SearchX, FileText, ExternalLink } from "lucide-react";
import { fetchCategories } from "../store/reducers/categorySlice.js";

// Accepts a string, an object ({ url | path }), or an array of those,
// and returns a single PDF URL (or an empty string).
const getMenuUrl = (...sources) => {
  for (const source of sources) {
    const item = Array.isArray(source) ? source[0] : source;
    const url = typeof item === "string" ? item : item?.url || item?.path || "";

    if (typeof url === "string" && url.trim()) return url;
  }

  return "";
};

const getMenuFileName = (url = "") => {
  try {
    const name = decodeURIComponent(url.split("?")[0].split("/").pop() || "");
    return name || "menu.pdf";
  } catch {
    return "menu.pdf";
  }
};

function ProfileNotFound({ slug }) {
  return (
    <div
      dir="rtl"
      className="w-full min-h-screen bg-gradient-to-br from-[#ffafcc] via-[#ff8fa3] to-[#4c956c] px-4 py-10 sm:p-8 flex justify-center items-center overflow-hidden"
    >
      <div className="w-full max-w-lg bg-white/90 backdrop-blur-xl rounded-[28px] shadow-2xl shadow-black/10 border border-white/60 px-6 sm:px-10 py-12 flex flex-col items-center text-center">
        <div className="relative flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-[#880d1e]/10 to-[#2f6647]/10 ring-4 ring-[#4c956c]/15">
          <SearchX className="w-11 h-11 text-[#880d1e]" strokeWidth={1.75} />
        </div>
        <p className="mt-6 text-7xl sm:text-8xl font-extrabold leading-none tracking-tight bg-gradient-to-r from-[#880d1e] to-[#2f6647] bg-clip-text text-transparent select-none">
          404
        </p>
        <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-[#1e293b]">
          الصفحة غير موجودة
        </h1>
        <p className="mt-3 text-[15px] font-medium text-[#64748B] leading-relaxed max-w-md">
          عذرًا، لم نتمكن من العثور على الصفحة التي تبحث عنها. ربما تم تغيير
          الرابط أو حذف الصفحة، أو أن الرابط غير صحيح.
        </p>
        {slug && (
          <div
            dir="ltr"
            className="mt-5 max-w-full px-4 py-2 rounded-xl bg-[#F8FAFC] border border-gray-300 text-sm font-medium text-[#475569] truncate"
          >
            /{slug}
          </div>
        )}
        <div className="mt-8 w-full flex flex-col sm:flex-row items-stretch justify-center gap-3">
          <Link
            to="/"
            className="flex items-center justify-center gap-x-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#a53860] to-[#880d1e] text-white font-bold text-sm shadow-lg shadow-[#a53860]/25 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
          >
            العودة للصفحة الرئيسية
            <MdKeyboardDoubleArrowLeft className="text-xl" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const [profileNoToken, setProfileNoToken] = useState(null);
  const [fetchStatus, setFetchStatus] = useState("loading");

  const token = useSelector((state) => state?.auth?.token);
  const profile = useSelector((state) => state?.profile?.profile);
  const backendLoading = useSelector((state) => state?.profile?.loading);
  const { slug } = useParams();
  const dispatch = useDispatch();
  const categories = useSelector((state) => state?.category?.categories);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setFetchStatus("loading");
    if (token) {
      dispatch(fetchProfileById(slug))
        .unwrap()
        .then((result) => {
          if (cancelled) return;
          setFetchStatus(result ? "found" : "notFound");
        })
        .catch((err) => {
          if (cancelled) return;
          console.warn("Backend fetch failed, falling back to Firebase:", err);
          setFetchStatus("notFound");
        });
    } else {
      dispatch(fetchGeneralProfileById(slug))
        .unwrap()
        .then((result) => {
          if (cancelled) return;
          setFetchStatus(result ? "found" : "notFound");
        })
        .catch((err) => {
          if (cancelled) return;
          console.warn("Backend fetch failed, falling back to Firebase:", err);
          setFetchStatus("notFound");
        });
    }
    return () => {
      cancelled = true;
    };
  }, [dispatch, slug]);

  const loading = fetchStatus === "loading" || (token ? backendLoading : false);

  const displayName = profile?.name ?? profileNoToken?.name;
  const displayCover = profile?.cover ?? profileNoToken?.coverURL;
  const displayLogo = profile?.logo ?? profileNoToken?.logoURL;
  const displayAbout = profile?.about_us ?? profileNoToken?.bio;
  const displayEmail = profile?.email ?? profileNoToken?.email;
  const displayAddress = profile?.address ?? profileNoToken?.address;
  const displayPhone = profile?.phone ?? profileNoToken?.phoneNumber;
  const displayFacebook = profile?.facebook ?? profileNoToken?.facebookURL;
  const displayInstagram = profile?.instagram ?? profileNoToken?.instagramURL;
  const displayTiktok = profile?.tiktok ?? profileNoToken?.tiktokURL;
  const displayWhatsapp = profile?.whatsapp ?? profileNoToken?.whatsappURL;
  const displayActivity = categories?.find(
    (cat) => cat?.id === profile?.activity_id,
  );

  const getFirstUrl = (...sources) => {
    for (const source of sources) {
      const item = Array.isArray(source) ? source[0] : source;
      const url =
        typeof item === "string" ? item : item?.url || item?.path || "";

      if (typeof url === "string" && url.trim()) return url;
    }

    return "";
  };

  const walletUrl = getFirstUrl(
    profile?.["wallet-link"],
    profile?.walletUrl,
    profileNoToken?.walletUrl,
  );

  const instaUrl = getFirstUrl(
    profile?.["insta-link"],
    profile?.instapayUrl,
    profileNoToken?.instapayUrl,
  );
  const menuUrl = getFirstUrl(
    profile?.menu_url,
    profile?.menuUrl,
    profile?.menu,
    profileNoToken?.menuUrl,
    profileNoToken?.menu,
  );

  const menuFileName = getMenuFileName(menuUrl);

  const socialLinks = [
    displayWhatsapp && {
      key: "whatsapp",
      href: displayWhatsapp,
      label: "واتساب",
      icon: IoLogoWhatsapp,
      className: "bg-[#25D366] text-white hover:bg-[#1fb958]",
    },
    displayFacebook && {
      key: "facebook",
      href: displayFacebook,
      label: "فيسبوك",
      icon: FaFacebook,
      className: "bg-[#1877F2] text-white hover:bg-[#1466d6]",
    },

    displayInstagram && {
      key: "instagram",
      href: displayInstagram,
      label: "انستجرام",
      icon: BiLogoInstagramAlt,
      className:
        "bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white hover:opacity-90",
    },
    displayTiktok && {
      key: "tiktok",
      href: displayTiktok,
      label: "تيك توك",
      icon: SiTiktok,
      className:
        "bg-gradient-to-r from-[#25F4EE] to-[#FE2C55] text-white hover:opacity-90",
    },
  ].filter(Boolean);

  const paymentLinks = [
    walletUrl && {
      key: "wallet",
      href: walletUrl,
      label: "فودافون كاش",
      icon: FaWallet,
      className: "bg-[#E60000] text-white hover:bg-[#c40000]",
    },
    instaUrl && {
      key: "instapay",
      href: instaUrl,
      label: "انستا باى",
      icon: MdLink,
      className:
        "bg-gradient-to-r from-[#6b2c91] to-[#a53860] text-white hover:opacity-90",
    },
  ].filter(Boolean);

  const contactRows = [
    displayEmail && {
      key: "email",
      icon: Mail,
      href: `mailto:${displayEmail}`,
      text: displayEmail,
    },
    displayPhone && {
      key: "phone",
      icon: FaPhone,
      href: `tel:${displayPhone}`,
      text: displayPhone,
    },
    displayAddress && {
      key: "address",
      icon: HomeIcon,
      href: null,
      text: displayAddress,
    },
  ].filter(Boolean);

  if (!loading && fetchStatus === "notFound" && !profileNoToken) {
    return <ProfileNotFound slug={slug} />;
  }

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-[#ffafcc] via-[#ff8fa3] to-[#4c956c] px-4 py-10 sm:p-8 flex justify-center items-center overflow-hidden">
      <style>{`
        @keyframes splash-ring {
          0% { transform: scale(0.4); opacity: 0.55; }
          100% { transform: scale(1.8); opacity: 0; }
        }
      `}</style>
      {loading && (
        <div className="relative w-16 h-16 flex items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-white/70 animate-[splash-ring_1.1s_ease-out_infinite]" />
          <span className="relative w-8 h-8 rounded-full bg-white shadow-md" />
        </div>
      )}
      <div
        dir="rtl"
        className={`w-full max-w-2xl bg-white/90 backdrop-blur-xl rounded-[28px] shadow-2xl shadow-black/10 border border-white/60 overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          !loading
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-75 translate-y-8 pointer-events-none absolute"
        }`}
      >
        <div className="relative w-full h-56 sm:h-64">
          {displayCover ? (
            <img
              src={displayCover}
              alt="Cover"
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#f1f5f4] to-[#e6ece8]">
              <MdImageNotSupported className="text-6xl text-gray-300" />
            </div>
          )}
          <div
            className={`absolute left-1/2 -bottom-14 -translate-x-1/2 w-32 h-32 rounded-full bg-white p-1.5 shadow-xl transition-all duration-700 delay-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
              !loading ? "opacity-100 scale-100" : "opacity-0 scale-50"
            }`}
          >
            <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-[#f1f5f4] ring-4 ring-[#4c956c]/15">
              {displayLogo ? (
                <img
                  src={displayLogo}
                  alt="logo"
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <FaUserLarge className="text-5xl text-gray-300" />
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="pt-20 pb-8 px-6 sm:px-10 flex flex-col items-center">
          <h1
            className={`text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-[#880d1e] to-[#2f6647] bg-clip-text text-transparent text-center tracking-tight drop-shadow-sm transition-all duration-700 delay-300 ease-out ${
              !loading ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            {displayName}
          </h1>

          {displayActivity && (
            <span className="mt-1.5 px-3 py-1 rounded-full bg-[#4c956c]/10 text-[#2f6647] font-bold text-xs">
              {displayActivity?.name}
            </span>
          )}

          {displayAbout && (
            <p
              className={`mt-2 font-medium text-[15px] text-center text-[#64748B] max-w-md leading-relaxed transition-all duration-700 delay-[400ms] ease-out ${
                !loading
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              {displayAbout}
            </p>
          )}

          {displayActivity?.name?.trim() === "مطاعم وكافيهات" && menuUrl && (
            <div
              className={`mt-5 w-full max-w-md transition-all duration-700 delay-[475ms] ease-out ${
                !loading
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <a
                href={menuUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-x-3 w-full px-4 py-3 rounded-xl bg-[#F8FAFC] border border-gray-300 hover:border-[#a53860] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#880d1e]/10 text-[#880d1e] shrink-0">
                  <FileText className="w-5 h-5" />
                </span>

                <div className="flex flex-col min-w-0 flex-1 text-right">
                  <span className="text-sm font-bold text-[#1E293B]">
                    قائمة الطعام / المنيو
                  </span>
                  <span className="text-xs font-medium text-[#94A3B8] truncate text-right">
                    {menuFileName}
                  </span>
                </div>

                <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-[#a53860] transition-colors shrink-0" />
              </a>
            </div>
          )}

          {contactRows.length > 0 && (
            <div
              className={`mt-5 w-full flex flex-col items-stretch gap-2 max-w-md transition-all duration-700 delay-[450ms] ease-out ${
                !loading
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              {contactRows.map(({ key, icon: Icon, href, text }) => {
                const content = (
                  <div className="flex items-center gap-x-3 w-full px-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-gray-300">
                    <span className="flex items-center border border-gray-200 justify-center w-8 h-8 rounded-lg bg-gray-100 text-[#397a55] shadow-2xl shrink-0">
                      <Icon className="text-base" />
                    </span>
                    <span
                      dir="ltr"
                      className="font-medium text-sm text-[#475569] truncate text-right w-full"
                    >
                      {text}
                    </span>
                  </div>
                );
                return href ? (
                  <a
                    key={key}
                    href={href}
                    className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md rounded-xl"
                  >
                    {content}
                  </a>
                ) : (
                  <div key={key}>{content}</div>
                );
              })}
            </div>
          )}

          {/* Wallet link */}
          {paymentLinks.length > 0 && (
            <div
              className={`mt-6 w-full max-w-md pt-5 border-t border-gray-200 transition-all duration-700 delay-[490ms] ease-out ${
                !loading
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <p className="mb-3 text-center text-xs font-bold text-[#94A3B8]">
                طرق الدفع
              </p>
              <div className="flex flex-wrap justify-center gap-2.5">
                {paymentLinks.map(
                  ({ key, href, label, icon: Icon, className }) => (
                    <a
                      key={key}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex gap-x-1 items-center justify-center gap-y-1.5 px-3 py-3.5 rounded-xl font-bold text-xs shadow-md transition-all duration-300 hover:-translate-y-1 hover:scale-[1.03] active:scale-95 w-[calc(50%-5px)] ${className}`}
                    >
                      <Icon
                        className={key === "wallet" ? "text-sm" : "text-lg"}
                      />
                      <span className="flex items-center gap-x-1">{label}</span>
                    </a>
                  ),
                )}
              </div>
            </div>
          )}
          {socialLinks.length > 0 && (
            <div
              className={`mt-6 w-full flex flex-col pt-5 border-t border-gray-200 flex-wrap justify-center gap-2.5 transition-all duration-700 delay-[500ms] ease-out ${
                !loading
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <p className="mb-3 text-center text-xs font-bold text-[#94A3B8]">
                تواصل معنا
              </p>
              <div
                className={`w-full flex flex-wrap justify-center gap-2.5 transition-all duration-700 delay-[500ms] ease-out ${
                  !loading
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4"
                }`}
              >
                {socialLinks.map(
                  ({ key, href, label, icon: Icon, className }) => (
                    <a
                      key={key}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex gap-x-1 items-center justify-center gap-y-1.5 px-3 py-3.5 rounded-xl font-bold text-xs shadow-md transition-all duration-300 hover:-translate-y-1 hover:scale-[1.03] active:scale-95 w-[calc(50%-5px)] sm:w-[calc(25%-8px)] ${className}`}
                    >
                      <Icon className="text-xl" />
                      <span className="flex items-center gap-x-1">{label}</span>
                    </a>
                  ),
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
