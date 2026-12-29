"use client";

import { useEffect, useState } from "react";
import { Camera, Film, Upload } from "lucide-react";
import { apiClient, MediaCategory, MediaItem } from "@/lib/api";
import { SITE_CONFIG } from "@/config/site";

const GALLERY_CATEGORIES: { id: "ALL" | MediaCategory; label: string }[] = [
  { id: "ALL", label: "All Photos & Videos" },
  { id: "NEWBORN", label: "Newborn" },
  { id: "MILESTONES", label: "Milestones" },
  { id: "FAVORITE_MOMENTS", label: "Favorite Moments" },
  { id: "BAPTISM_CEREMONY", label: "Baptism Ceremony" },
  { id: "FAMILY", label: "Family" },
  { id: "PARENTS_GRANDPARENTS", label: "Parents & Grandparents" },
  { id: "GODPARENTS_RELATIVES", label: "Godparents & Relatives" },
  { id: "HIGHLIGHTS_VIDEO", label: "Highlights Video" },
  { id: "GUEST_CONTRIBUTION", label: "Guest Contributions" },
];

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

export function GallerySection() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<"ALL" | MediaCategory>("ALL");

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [contributorName, setContributorName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState("");
  const [uploadError, setUploadError] = useState("");

  useEffect(() => {
    if (!SITE_CONFIG.apiBaseUrl) return;
    apiClient
      .getPublicMedia(activeCategory === "ALL" ? undefined : activeCategory)
      .then((res) => setItems(res.items))
      .catch(() => {});
  }, [activeCategory]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError("");
    setUploadFeedback("");
    if (!file || !title.trim()) {
      setUploadError("Please select a photo or video and enter a title.");
      return;
    }

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) {
      setUploadError("Only image (JPG, PNG, WebP) and video (MP4, MOV) files are allowed.");
      return;
    }
    if (isImage && file.size > MAX_IMAGE_BYTES) {
      setUploadError("Images must be 10 MB or smaller.");
      return;
    }
    if (isVideo && file.size > MAX_VIDEO_BYTES) {
      setUploadError("Videos must be 100 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const presign = await apiClient.requestMediaPresign({
        fileName: file.name,
        contentType: file.type,
        fileSizeBytes: file.size,
        category: "GUEST_CONTRIBUTION",
        mediaType: isImage ? "IMAGE" : "VIDEO",
        title: title.trim(),
        contributorName: contributorName.trim() || undefined,
      });

      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error("Upload to storage failed.");
      }

      await apiClient.completeMediaUpload(presign.mediaId);
      setFile(null);
      setTitle("");
      setContributorName("");
      setUploadFeedback(
        "Thank you! Your photo/video was uploaded securely and will appear in the gallery once approved."
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <section id="gallery" className="py-16 sm:py-24 px-4 sm:px-6 bg-ivory-100/70">
      <div className="max-w-6xl mx-auto space-y-12">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.25em] text-champagne-700 mb-2">
            Cherished Moments
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal-900">
            Photo &amp; Video Gallery
          </h2>
          <div className="gold-divider mt-4" />
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap justify-center gap-2">
          {GALLERY_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs uppercase tracking-wider border transition-colors ${
                activeCategory === cat.id
                  ? "bg-champagne-600 text-white border-champagne-600"
                  : "bg-white text-charcoal-700 border-champagne-300"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Gallery Grid */}
        {items.length === 0 ? (
          <div className="luxury-card p-10 text-center max-w-2xl mx-auto space-y-3">
            <Camera className="w-8 h-8 text-champagne-600 mx-auto" />
            <p className="text-sm text-charcoal-700">
              Approved photos and baptism highlights videos will be displayed here.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <figure key={item.mediaId} className="luxury-card overflow-hidden">
                {item.mediaType === "VIDEO" ? (
                  <video
                    controls
                    preload="metadata"
                    poster={item.thumbnailUrl}
                    className="w-full h-64 object-cover bg-black"
                  >
                    <source src={item.publicUrl} />
                  </video>
                ) : (
                  <img
                    src={item.thumbnailUrl || item.publicUrl}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-64 object-cover"
                  />
                )}
                <figcaption className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-lg text-charcoal-900">
                      {item.title}
                    </h3>
                    {item.mediaType === "VIDEO" && (
                      <Film className="w-4 h-4 text-champagne-600 shrink-0" />
                    )}
                  </div>
                  {item.caption && (
                    <p className="text-xs text-charcoal-700 mt-1">{item.caption}</p>
                  )}
                  {item.contributorName && (
                    <p className="text-[11px] text-champagne-700 mt-1">
                      Shared by {item.contributorName}
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        {/* Guest Photo/Video Contribution Form */}
        <form
          onSubmit={handleUpload}
          className="luxury-card p-6 sm:p-8 max-w-2xl mx-auto space-y-4"
        >
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-champagne-600" />
            <h3 className="font-serif text-2xl text-charcoal-900">
              Share a Photo or Video
            </h3>
          </div>
          <p className="text-xs text-charcoal-700">
            Guest uploads are stored privately and reviewed by the parents before
            appearing in the public gallery.
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Photo/Video Title *"
              className="rounded-xl border border-champagne-300 px-4 py-2.5 text-sm bg-white"
            />
            <input
              type="text"
              value={contributorName}
              onChange={(e) => setContributorName(e.target.value)}
              placeholder="Your Name (optional)"
              className="rounded-xl border border-champagne-300 px-4 py-2.5 text-sm bg-white"
            />
          </div>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-sm text-charcoal-700 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:uppercase file:tracking-wider file:bg-champagne-100 file:text-champagne-700 hover:file:bg-champagne-300/40"
          />

          {uploadError && <p className="text-xs text-red-700">{uploadError}</p>}
          {uploadFeedback && (
            <p className="text-xs text-emerald-800">{uploadFeedback}</p>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="px-6 py-2.5 rounded-full bg-champagne-600 text-white text-xs uppercase tracking-wider hover:bg-champagne-700 disabled:opacity-50 transition-colors"
          >
            {uploading ? "Uploading..." : "Upload Contribution"}
          </button>
        </form>
      </div>
    </section>
  );
}
