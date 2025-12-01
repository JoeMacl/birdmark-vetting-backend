"use client";

import { useState } from "react";
import ReviewVetForm from "./ReviewVetForm";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearchPlus } from "@fortawesome/free-solid-svg-icons";

type Record = {
  ID: number;
  speciesName: string;
  btoCode: string;
  image1: string;
  image2?: string | null;
  image3?: string | null;
  remarks: string | null;
  recordDate: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export default function VettingFormClient({ records }: { records: Record[] }) {
  const [page, setPage] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);
  const [showLargeImage, setShowLargeImage] = useState(false);
  const [magnifiedImageIndex, setMagnifiedImageIndex] = useState(0);

  const totalPages = records.length;
  const currentRecord = records[page] || null;

  const imageSlides = [
    currentRecord?.image1,
    currentRecord?.image2,
    currentRecord?.image3,
  ]
    .filter((img) => !!img)
    .map(
      (img) => `${process.env.NEXT_PUBLIC_LEG_FLAG_IMAGES_URL}${img}`
    ) as string[];

  const handlePrev = () => {
    if (page > 0) {
      setPage((p) => p - 1);
      setImageIndex(0);
    }
  };

  const handleNext = () => {
    if (page < totalPages - 1) {
      setPage((p) => p + 1);
      setImageIndex(0);
    }
  };

  const handlePrevImage = () => {
    setImageIndex((prev) => (prev > 0 ? prev - 1 : imageSlides.length - 1));
  };

  const handleNextImage = () => {
    setImageIndex((prev) => (prev < imageSlides.length - 1 ? prev + 1 : 0));
  };

  return (
    <>
      {/* Record Navigation - Outside main content */}
      <div className="mb-4">
        <div className="flex justify-center gap-3 items-center">
          <button
            onClick={handlePrev}
            disabled={page === 0}
            className={`px-3 py-1 text-sm rounded transition-colors ${
              page === 0
                ? "bg-gray-200 cursor-not-allowed text-gray-400"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            ← Previous
          </button>
          <div className="text-sm text-gray-600 px-2">
            {page + 1} / {totalPages}
          </div>
          <button
            onClick={handleNext}
            disabled={page === totalPages - 1}
            className={`px-3 py-1 text-sm rounded transition-colors ${
              page === totalPages - 1
                ? "bg-gray-200 cursor-not-allowed text-gray-400"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Next →
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 min-w-0 font-sans w-full max-w-7xl mx-auto px-8">
        {/* Left Side - Image */}
        <div className="col-span-12 md:col-span-7 min-w-0 flex flex-col gap-6">
          {imageSlides.length > 0 ? (
            <>
              <div className="relative w-full max-w-[700px] aspect-square mx-auto">
                <img
                  src={imageSlides[imageIndex]}
                  alt={`Image ${imageIndex + 1} of ${
                    currentRecord?.speciesName || "Unknown species"
                  }`}
                  className="absolute inset-0 w-full h-full object-cover rounded-xl shadow"
                />
                <button
                  onClick={() => {
                    setMagnifiedImageIndex(imageIndex);
                    setShowLargeImage(true);
                  }}
                  className="absolute top-3 right-3 bg-white/80 hover:bg-white p-2 rounded-full shadow-md transition-all duration-200"
                  title="View larger image"
                  aria-label="View larger image"
                >
                  <FontAwesomeIcon
                    icon={faSearchPlus}
                    className="text-gray-700 text-lg"
                  />
                </button>
              </div>

              {imageSlides.length > 1 && (
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={handlePrevImage}
                    className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300"
                  >
                    ◀ Prev Image
                  </button>
                  <button
                    onClick={handleNextImage}
                    className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300"
                  >
                    Next Image ▶
                  </button>
                </div>
              )}

              <p className="text-sm text-gray-600 text-center">
                Image {imageIndex + 1} of {imageSlides.length}
              </p>
            </>
          ) : (
            <div className="flex items-center justify-center h-64 border rounded-xl">
              <p className="text-gray-500">No images available</p>
            </div>
          )}
        </div>

        {/* Right Side - Review & Vet Form */}
        <div className="col-span-12 md:col-span-5 min-w-0 flex flex-col gap-6">
          <ReviewVetForm
            key={currentRecord?.ID ?? "none"}
            currentRecord={currentRecord}
            onSubmitted={() => {
              if (page < totalPages - 1) {
                setPage((p) => p + 1);
                setImageIndex(0);
              }
            }}
          />
        </div>
      </div>

      {/* Large Image Modal (outside main wrapper) */}
      {showLargeImage && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[9999] p-4">
          <div className="relative max-w-[90vw] max-h-[90vh] flex flex-col items-center">
            <img
              src={imageSlides[magnifiedImageIndex]}
              alt={`Large image ${magnifiedImageIndex + 1} of ${
                currentRecord?.speciesName || "Unknown species"
              }`}
              className="max-w-full max-h-full rounded shadow-lg"
              style={{
                objectFit: "contain",
                maxWidth: "90vw",
                maxHeight: "90vh",
                width: "auto",
                height: "auto",
              }}
              onLoad={(e) => {
                const img = e.target as HTMLImageElement;
                const maxWidth = window.innerWidth * 0.9;
                const maxHeight = window.innerHeight * 0.9;
                if (
                  img.naturalWidth > maxWidth ||
                  img.naturalHeight > maxHeight
                ) {
                  const ratio = Math.min(
                    maxWidth / img.naturalWidth,
                    maxHeight / img.naturalHeight
                  );
                  img.style.width = `${img.naturalWidth * ratio}px`;
                  img.style.height = `${img.naturalHeight * ratio}px`;
                }
              }}
            />
            <div className="mt-2 bg-black bg-opacity-50 text-white px-3 py-1 rounded text-sm">
              Image {magnifiedImageIndex + 1} of {imageSlides.length}
            </div>
            <button
              onClick={() => setShowLargeImage(false)}
              className="absolute top-4 right-4 bg-white bg-opacity-80 hover:bg-opacity-100 p-2 rounded-full shadow-md transition-all duration-200 text-gray-700 font-bold text-xl"
              title="Close"
            >
              ×
            </button>
            {imageSlides.length > 1 && (
              <>
                <button
                  onClick={() =>
                    setMagnifiedImageIndex((prev) =>
                      prev > 0 ? prev - 1 : imageSlides.length - 1
                    )
                  }
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-80 hover:bg-opacity-100 p-3 rounded-full shadow-md transition-all duration-200 text-gray-700 font-bold text-xl"
                  title="Previous image"
                >
                  ◀
                </button>
                <button
                  onClick={() =>
                    setMagnifiedImageIndex((prev) =>
                      prev < imageSlides.length - 1 ? prev + 1 : 0
                    )
                  }
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-80 hover:bg-opacity-100 p-3 rounded-full shadow-md transition-all duration-200 text-gray-700 font-bold text-xl"
                  title="Next image"
                >
                  ▶
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
