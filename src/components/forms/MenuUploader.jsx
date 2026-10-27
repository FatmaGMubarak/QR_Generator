
import { useRef, useState, useEffect } from "react";
import { FaFilePdf } from "react-icons/fa";
import { RiDeleteBin5Fill } from "react-icons/ri";

const DEFAULT_MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const formatSize = (bytes) => {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const getFileName = (url = "") => {
  try {
    const pathname = new URL(url, window.location.origin).pathname;
    return decodeURIComponent(pathname.split("/").pop()) || "menu.pdf";
  } catch {
    return "menu.pdf";
  }
};

export default function MenuUploader({
  url = "",
  file = null,
  onChange,
  onRemove,
  maxSize = DEFAULT_MAX_SIZE,
}) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [localUrl, setLocalUrl] = useState("");

  // Create a preview URL for the newly selected PDF.
  useEffect(() => {
    if (!file) {
      setLocalUrl("");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setLocalUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  const displayedUrl = file ? localUrl : url;
  const displayedName = file?.name || (url ? getFileName(url) : "");
  const displayedSize = file ? formatSize(file.size) : null;

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;

    const isPdf =
      selectedFile.type === "application/pdf" ||
      selectedFile.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setError("برجاء اختيار ملف PDF فقط.");
      return;
    }

    if (selectedFile.size > maxSize) {
      setError(
        `الحد الأقصى لحجم ملف PDF هو ${formatSize(maxSize)}.`,
      );
      return;
    }

    setError("");

    // There is only one menu PDF. Selecting another replaces it.
    onChange(selectedFile);
  };

  const handleRemove = () => {
    setError("");
    onRemove?.();
  };

  return (
    <div className="w-full">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFile(event.dataTransfer.files?.[0]);
        }}
        className={`rounded-2xl border-2 border-dashed p-5 md:p-6 transition-colors ${
          dragging
            ? "border-[#a53860] bg-[#a53860]/5"
            : "border-[#CBD5E1] bg-[#F8FAFC]"
        }`}
      >
        {displayedUrl ? (
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <FaFilePdf size={32} />
            </div>

            <div className="min-w-0 flex-1 text-center sm:text-right">
              <p className="break-all font-bold text-[#1E293B]">
                {displayedName}
              </p>

              <p className="mt-1 text-sm text-[#64748B]">
                {file
                  ? `الحجم: ${displayedSize}`
                  : "ملف PDF محفوظ حاليًا"}
              </p>

              <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-3">
                <a
                  href={displayedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-white border border-[#CBD5E1] px-3 py-2 text-sm font-bold text-[#334155] hover:border-[#a53860] hover:text-[#a53860]"
                >
                  معاينة PDF
                </a>

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="rounded-lg bg-[#a53860] px-3 py-2 text-sm font-bold text-white hover:bg-[#8d2f50]"
                >
                  تغيير ملف PDF
                </button>

                <button
                  type="button"
                  onClick={handleRemove}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50"
                >
                  <RiDeleteBin5Fill />
                  إزالة
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center py-5 text-center"
          >
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <FaFilePdf size={32} />
            </div>

            <p className="font-bold text-[#1E293B]">
              اضغط لاختيار ملف PDF
            </p>

            <p className="mt-2 text-sm text-[#64748B]">
              أو اسحب الملف وأفلته هنا
            </p>

            <p className="mt-1 text-xs text-[#94A3B8]">
              ملف واحد فقط، بحد أقصى {formatSize(maxSize)}
            </p>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(event) => {
          handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
