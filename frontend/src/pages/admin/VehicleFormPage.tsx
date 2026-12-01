import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  ErrorAlert,
  LoadingState,
  RupiahInput,
  VideoDropzone,
} from '../../components/ui';
import { extractApiError } from '../../services/api';
import {
  uploadVehicleImages,
  uploadVehicleVideo,
} from '../../services/media.service';
import {
  createVehicle,
  getAdminVehicleById,
  updateVehicle,
  updateVehicleStatus,
} from '../../services/vehicle.service';
import type { VehicleMediaItem } from '../../types/media';
import type {
  EditableVehicleStatus,
  VehicleCondition,
  VehicleDetailItem,
} from '../../types/vehicle';

interface SpecEntry {
  key: string;
  value: string;
}

interface QueuedPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILES_PER_UPLOAD = 10;
const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;

function specsObjectToEntries(
  specs: Record<string, unknown> | null | undefined,
): SpecEntry[] {
  if (!specs || typeof specs !== 'object') {
    return [];
  }
  return Object.entries(specs).map(([key, val]) => ({
    key,
    value: typeof val === 'string' ? val : JSON.stringify(val),
  }));
}

function entriesToSpecsObject(
  entries: SpecEntry[],
): Record<string, unknown> | null {
  const cleaned = entries
    .map((entry) => ({
      key: entry.key.trim(),
      value: entry.value.trim(),
    }))
    .filter((entry) => entry.key.length > 0 && entry.value.length > 0);

  if (cleaned.length === 0) {
    return null;
  }

  const record: Record<string, unknown> = {};
  for (const item of cleaned) {
    record[item.key] = item.value;
  }
  return record;
}

export function VehicleFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const queuedPhotosRef = useRef<QueuedPhoto[]>([]);

  const [loadingInitial, setLoadingInitial] = useState(isEditMode);
  const [initialVehicle, setInitialVehicle] = useState<VehicleDetailItem | null>(
    null,
  );

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState<VehicleCondition>('USED');

  const [catalogPrice, setCatalogPrice] = useState('');
  const [status, setStatus] = useState<EditableVehicleStatus>('AVAILABLE');
  const [isFeatured, setIsFeatured] = useState(false);

  const [queuedPhotos, setQueuedPhotos] = useState<QueuedPhoto[]>([]);
  queuedPhotosRef.current = queuedPhotos;
  const [existingMedia, setExistingMedia] = useState<VehicleMediaItem[]>([]);
  const [queuedVideoFile, setQueuedVideoFile] = useState<File | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const [optionalOpen, setOptionalOpen] = useState(false);
  const [transmission, setTransmission] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [mileage, setMileage] = useState('');
  const [color, setColor] = useState('');
  const [engineCapacity, setEngineCapacity] = useState('');
  const [description, setDescription] = useState('');
  const [specEntries, setSpecEntries] = useState<SpecEntry[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);
  const createdVehicleIdRef = useRef<string | null>(null);

  const revokeUrls = useCallback((items: QueuedPhoto[]) => {
    for (const item of items) {
      URL.revokeObjectURL(item.previewUrl);
    }
  }, []);

  useEffect(() => {
    return () => {
      for (const item of queuedPhotosRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  useEffect(() => {
    if (!id) {
      setLoadingInitial(false);
      return;
    }

    let active = true;
    setLoadingInitial(true);
    setErrorMessage(null);

    getAdminVehicleById(id)
      .then((detail) => {
        if (!active) {
          return;
        }
        setInitialVehicle(detail);
        setName(detail.name);
        setBrand(detail.brand);
        setModel(detail.model);
        setYear(String(detail.year));
        setCategory(detail.category);
        setCondition(detail.condition);
        setCatalogPrice(detail.catalogPrice);
        setStatus(detail.status === 'SOLD' ? 'AVAILABLE' : detail.status);
        setIsFeatured(detail.isFeatured);
        setExistingMedia(detail.media ?? []);
        setTransmission(detail.transmission ?? '');
        setFuelType(detail.fuelType ?? '');
        setMileage(
          detail.mileage !== null && detail.mileage !== undefined
            ? String(detail.mileage)
            : '',
        );
        setColor(detail.color ?? '');
        setEngineCapacity(detail.engineCapacity ?? '');
        setDescription(detail.description ?? '');
        setSpecEntries(specsObjectToEntries(detail.specifications));
      })
      .catch((err) => {
        if (!active) {
          return;
        }
        const parsed = extractApiError(err, 'Gagal memuat data unit.');
        setErrorCode(parsed.code);
        setErrorMessage(parsed.message);
      })
      .finally(() => {
        if (active) {
          setLoadingInitial(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handlePhotoSelection = (event: ChangeEvent<HTMLInputElement>) => {
    setMediaError(null);
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      return;
    }

    if (queuedPhotosRef.current.length + files.length > MAX_FILES_PER_UPLOAD) {
      setMediaError(`Maksimal ${MAX_FILES_PER_UPLOAD} foto per proses upload.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const nextItems: QueuedPhoto[] = [];
    for (const file of files) {
      if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
        setMediaError(`Format "${file.name}" harus JPG, PNG, atau WEBP.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setMediaError(`Ukuran "${file.name}" melebihi 4 MB.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      nextItems.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setQueuedPhotos((prev) => [...prev, ...nextItems]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveQueuedPhoto = (photoId: string) => {
    setQueuedPhotos((prev) => {
      const removed = prev.find((p) => p.id === photoId);
      if (removed) {
        URL.revokeObjectURL(removed.previewUrl);
      }
      return prev.filter((p) => p.id !== photoId);
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setErrorCode(undefined);
    setMediaError(null);

    if (name.trim().length < 2) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Nama unit minimal 2 karakter.');
      return;
    }

    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear) || parsedYear < 1950 || parsedYear > 2100) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Tahun unit harus angka bulat antara 1950 dan 2100.');
      return;
    }

    if (!brand.trim() || !model.trim() || !category.trim()) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Merek, model, dan kategori unit wajib diisi.');
      return;
    }

    if (!catalogPrice || !/^\d+$/.test(catalogPrice) || catalogPrice === '0') {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Harga katalog wajib diisi dengan nominal Rupiah positif.');
      return;
    }

    let parsedMileage: number | null = null;
    if (mileage.trim().length > 0) {
      const m = Number(mileage.trim());
      if (!Number.isInteger(m) || m < 0) {
        setErrorCode('VALIDATION_ERROR');
        setErrorMessage('Kilometer harus angka bulat >= 0.');
        return;
      }
      parsedMileage = m;
    }

    const basePayload = {
      name: name.trim(),
      brand: brand.trim(),
      model: model.trim(),
      year: parsedYear,
      category: category.trim(),
      condition,
      catalogPrice,
      isFeatured,
      transmission: transmission.trim() || null,
      fuelType: fuelType.trim() || null,
      mileage: parsedMileage,
      color: color.trim() || null,
      engineCapacity: engineCapacity.trim() || null,
      description: description.trim() || null,
      specifications: entriesToSpecsObject(specEntries),
    };

    setSubmitting(true);
    setMediaError(null);
    let savedVehicleId = isEditMode && id ? id : createdVehicleIdRef.current;
    let savedVehicleName = name.trim();

    try {
      const saved = savedVehicleId
        ? await updateVehicle(savedVehicleId, basePayload)
        : await createVehicle({ ...basePayload, status });

      savedVehicleId = saved.id;
      savedVehicleName = saved.name;
      if (!isEditMode) {
        createdVehicleIdRef.current = saved.id;
      }

      if (
        (isEditMode || createdVehicleIdRef.current !== null) &&
        initialVehicle &&
        !initialVehicle.isArchived &&
        initialVehicle.status !== 'SOLD' &&
        status !== initialVehicle.status
      ) {
        await updateVehicleStatus(saved.id, status);
      }

      if (queuedPhotosRef.current.length > 0) {
        try {
          await uploadVehicleImages(
            saved.id,
            queuedPhotosRef.current.map((p) => p.file),
          );
          revokeUrls(queuedPhotosRef.current);
          setQueuedPhotos([]);
        } catch (uploadErr) {
          const parsedUpload = extractApiError(
            uploadErr,
            'Data unit tersimpan, tetapi gagal mengunggah foto.',
          );
          setMediaError(`${parsedUpload.message} (${parsedUpload.code})`);
          throw uploadErr;
        }
      }

      if (queuedVideoFile) {
        try {
          await uploadVehicleVideo(saved.id, queuedVideoFile);
          setQueuedVideoFile(null);
        } catch (videoErr) {
          const parsedVideo = extractApiError(
            videoErr,
            'Data unit tersimpan, tetapi gagal mengunggah video.',
          );
          setMediaError(`${parsedVideo.message} (${parsedVideo.code})`);
          throw videoErr;
        }
      }

      navigate('/admin/vehicles', {
        replace: true,
        state: {
          flashSuccess: isEditMode
            ? `Data unit "${savedVehicleName}" berhasil diperbarui.`
            : `Unit "${savedVehicleName}" berhasil ditambahkan.`,
        },
      });
    } catch (err) {
      const parsed = extractApiError(
        err,
        isEditMode
          ? 'Gagal memperbarui data unit.'
          : 'Gagal menyimpan unit baru.',
      );
      setErrorCode(parsed.code);
      setErrorMessage(
        createdVehicleIdRef.current && !isEditMode
          ? `Unit "${savedVehicleName}" sudah tersimpan, namun gagal mengunggah media: ${parsed.message}`
          : parsed.message,
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) {
    return <LoadingState message="Memuat data unit..." />;
  }

  if (isEditMode && !initialVehicle && errorMessage) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/vehicles"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Daftar Unit
        </Link>
        <ErrorAlert message={errorMessage} code={errorCode} />
      </div>
    );
  }

  const optionalFilledCount =
    [transmission, fuelType, mileage, color, engineCapacity, description].filter(
      (v) => v.trim().length > 0,
    ).length + specEntries.length;

  const existingPhotos = existingMedia.filter((m) => m.type === 'IMAGE');
  const existingVideos = existingMedia.filter((m) => m.type === 'VIDEO');

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <Link
            to="/admin/vehicles"
            className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A] hover:text-[#1E3A8A]"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Link>
          <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#0F172A] sm:text-3xl">
            {isEditMode ? 'Edit Unit Kendaraan' : 'Tambah Unit Baru'}
          </h1>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 self-start rounded-sm bg-[#EA580C] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {submitting ? 'Menyimpan...' : 'Simpan Unit'}
        </button>
      </div>

      {errorMessage && (
        <ErrorAlert
          message={errorMessage}
          code={errorCode}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      <section className="rounded-md border border-[#E2E8F0] bg-white p-4 sm:p-6">
        <h2 className="border-b border-[#E2E8F0] pb-3 font-display text-lg font-bold uppercase tracking-tight text-[#1E3A8A]">
          1. Info Utama
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
          <div className="md:col-span-2 lg:col-span-8">
            <label
              htmlFor="vehicle-name"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Nama Unit <span className="text-rose-600">*</span>
            </label>
            <input
              id="vehicle-name"
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Mitsubishi Fuso Canter FE 74 HD 2022"
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="vehicle-year"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Tahun <span className="text-rose-600">*</span>
            </label>
            <input
              id="vehicle-year"
              type="number"
              required
              min={1950}
              max={2100}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="vehicle-brand"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Merek <span className="text-rose-600">*</span>
            </label>
            <input
              id="vehicle-brand"
              type="text"
              required
              maxLength={100}
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Contoh: Hino / Mitsubishi / Isuzu"
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="vehicle-model"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Model <span className="text-rose-600">*</span>
            </label>
            <input
              id="vehicle-model"
              type="text"
              required
              maxLength={100}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Contoh: Canter FE 74 / Dutro 130 HD"
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="vehicle-category"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Kategori <span className="text-rose-600">*</span>
            </label>
            <input
              id="vehicle-category"
              type="text"
              required
              maxLength={100}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Contoh: Truk Box / Dump Truck / Pickup"
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="vehicle-condition"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Kondisi <span className="text-rose-600">*</span>
            </label>
            <select
              id="vehicle-condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value as VehicleCondition)}
              className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
            >
              <option value="USED">Bekas (USED)</option>
              <option value="NEW">Baru (NEW)</option>
            </select>
          </div>
        </div>
      </section>

      <section className="rounded-md border border-[#E2E8F0] bg-white p-4 sm:p-6">
        <h2 className="border-b border-[#E2E8F0] pb-3 font-display text-lg font-bold uppercase tracking-tight text-[#1E3A8A]">
          2. Harga &amp; Status
        </h2>

        <div className="mt-5 grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:gap-5">
          <div>
            <RupiahInput
              id="vehicle-catalog-price"
              label="Harga Katalog (Tampil di Website)"
              required
              value={catalogPrice}
              onChange={setCatalogPrice}
              placeholder="350.000.000"
            />
          </div>

          <div>
            <label
              htmlFor="vehicle-status"
              className="mb-1.5 block text-xs font-semibold text-[#334155]"
            >
              Status Unit
            </label>
            {isEditMode &&
            (initialVehicle?.isArchived || initialVehicle?.status === 'SOLD') ? (
              <div className="rounded-sm border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-sm font-bold text-[#0F172A]">
                {initialVehicle.status}
              </div>
            ) : (
              <select
                id="vehicle-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as EditableVehicleStatus)
                }
                className="w-full rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
              >
                <option value="AVAILABLE">Tersedia (AVAILABLE)</option>
                <option value="BOOKING">Booking (BOOKING)</option>
                <option value="DRAFT">Draft (Belum Tampil di Website)</option>
              </select>
            )}
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="vehicle-featured"
              className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#0F172A]"
            >
              <input
                id="vehicle-featured"
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 shrink-0 rounded-sm border-slate-300 text-[#EA580C] focus:ring-[#EA580C]"
              />
              <span>Tampilkan sebagai Unit Unggulan di Halaman Depan</span>
            </label>
          </div>
        </div>
      </section>

      <section className="space-y-5 rounded-md border border-[#E2E8F0] bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-2 border-b border-[#E2E8F0] pb-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-lg font-bold uppercase tracking-tight text-[#1E3A8A]">
            3. Foto &amp; Video
          </h2>
          {isEditMode && id && (
            <Link
              to={`/admin/media?vehicleId=${id}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3A8A] hover:text-[#EA580C]"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Atur Urutan / Foto Utama
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>

        {mediaError && <ErrorAlert message={mediaError} onDismiss={() => setMediaError(null)} />}

        {isEditMode && existingPhotos.length > 0 && (
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-500">
              Foto Terpasang ({existingPhotos.length})
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {existingPhotos.map((img) => (
                <div
                  key={img.id}
                  className={`relative overflow-hidden rounded-sm border ${
                    img.isPrimary ? 'border-[#EA580C] ring-1 ring-[#EA580C]' : 'border-[#E2E8F0]'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={name}
                    className="h-20 w-full object-cover"
                  />
                  {img.isPrimary && (
                    <span className="absolute left-1 top-1 rounded-sm bg-[#EA580C] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                      UTAMA
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-sm border border-[#1E3A8A] bg-white px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white sm:w-auto">
            <Upload className="h-4 w-4 shrink-0" />
            <span>
              {isEditMode
                ? 'Tambah Foto Baru'
                : 'Pilih Foto Unit (JPG/PNG/WebP, maks. 4 MB)'}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelection}
              className="hidden"
            />
          </label>

          {queuedPhotos.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {queuedPhotos.map((item) => (
                <div
                  key={item.id}
                  className="relative overflow-hidden rounded-sm border border-[#E2E8F0] bg-[#F8FAFC]"
                >
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-24 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveQueuedPhoto(item.id)}
                    aria-label="Hapus foto dari antrean"
                    className="absolute right-1 top-1 rounded-sm bg-[#0F172A]/80 p-1 text-white hover:bg-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5 border-t border-[#E2E8F0] pt-4">
          {isEditMode && existingVideos.length > 0 && (
            <div className="space-y-1 text-xs text-slate-600">
              <p className="font-semibold text-[#334155]">Video Tersimpan:</p>
              {existingVideos.map((vid) => (
                <div key={vid.id} className="flex min-w-0 items-center gap-2 font-mono">
                  <Video className="h-3.5 w-3.5 shrink-0 text-[#1E3A8A]" />
                  <span className="truncate">{vid.url}</span>
                </div>
              ))}
            </div>
          )}

          <VideoDropzone
            label="Unggah Video Unit (Opsional)"
            file={queuedVideoFile}
            disabled={submitting}
            onFileChange={setQueuedVideoFile}
          />
        </div>
      </section>

      <section className="rounded-md border border-[#E2E8F0] bg-white">
        <button
          type="button"
          onClick={() => setOptionalOpen((prev) => !prev)}
          aria-expanded={optionalOpen}
          className="flex w-full items-center justify-between gap-2 px-4 py-4 text-left hover:bg-[#F8FAFC] sm:px-6"
        >
          <div className="flex flex-wrap items-center gap-2">
            {optionalOpen ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
            )}
            <span className="font-display text-base font-bold uppercase tracking-tight text-[#0F172A]">
              Spesifikasi Tambahan (Opsional)
            </span>
            {optionalFilledCount > 0 && (
              <span className="rounded-sm bg-[#1E3A8A] px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-white">
                {optionalFilledCount} terisi
              </span>
            )}
          </div>
          <span className="shrink-0 text-xs font-medium text-slate-500">
            {optionalOpen ? 'Tutup' : 'Buka Detail'}
          </span>
        </button>

        {optionalOpen && (
          <div className="space-y-5 border-t border-[#E2E8F0] p-4 sm:p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-3">
                <label
                  htmlFor="vehicle-transmission"
                  className="mb-1.5 block text-xs font-semibold text-[#334155]"
                >
                  Transmisi
                </label>
                <input
                  id="vehicle-transmission"
                  type="text"
                  maxLength={100}
                  value={transmission}
                  onChange={(e) => setTransmission(e.target.value)}
                  placeholder="MT / AT"
                  className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="vehicle-fuel"
                  className="mb-1.5 block text-xs font-semibold text-[#334155]"
                >
                  Bahan Bakar
                </label>
                <input
                  id="vehicle-fuel"
                  type="text"
                  maxLength={100}
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value)}
                  placeholder="Diesel / Bensin"
                  className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="vehicle-mileage"
                  className="mb-1.5 block text-xs font-semibold text-[#334155]"
                >
                  Kilometer
                </label>
                <input
                  id="vehicle-mileage"
                  type="number"
                  min={0}
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  placeholder="45000"
                  className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#0F172A] outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="vehicle-color"
                  className="mb-1.5 block text-xs font-semibold text-[#334155]"
                >
                  Warna
                </label>
                <input
                  id="vehicle-color"
                  type="text"
                  maxLength={100}
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="Kuning / Putih"
                  className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="lg:col-span-4">
                <label
                  htmlFor="vehicle-engine"
                  className="mb-1.5 block text-xs font-semibold text-[#334155]"
                >
                  Kapasitas Mesin
                </label>
                <input
                  id="vehicle-engine"
                  type="text"
                  maxLength={100}
                  value={engineCapacity}
                  onChange={(e) => setEngineCapacity(e.target.value)}
                  placeholder="3.908 cc"
                  className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="md:col-span-2 lg:col-span-8">
                <label
                  htmlFor="vehicle-description"
                  className="mb-1.5 block text-xs font-semibold text-[#334155]"
                >
                  Deskripsi Unit
                </label>
                <textarea
                  id="vehicle-description"
                  rows={3}
                  maxLength={5000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Kondisi sasis, mesin, karoseri, dan kelengkapan surat..."
                  className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#334155]">
                  Atribut Ekstra (Key / Value)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSpecEntries((prev) => [...prev, { key: '', value: '' }])
                  }
                  className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#1E3A8A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Atribut
                </button>
              </div>

              {specEntries.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  {specEntries.map((entry, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col gap-2 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 sm:flex-row sm:items-center sm:border-0 sm:bg-transparent sm:p-0"
                    >
                      <input
                        type="text"
                        value={entry.key}
                        onChange={(e) =>
                          setSpecEntries((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, key: e.target.value } : r,
                            ),
                          )
                        }
                        placeholder="Nama atribut (mis. Panjang Bak)"
                        className="w-full rounded-sm border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A] sm:w-5/12"
                      />
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={entry.value}
                          onChange={(e) =>
                            setSpecEntries((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, value: e.target.value } : r,
                              ),
                            )
                          }
                          placeholder="Nilai (mis. 4,2 meter)"
                          className="min-w-0 flex-1 rounded-sm border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSpecEntries((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Hapus atribut"
                          className="shrink-0 rounded-sm p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-col-reverse gap-2.5 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
        <Link
          to="/admin/vehicles"
          className="inline-flex items-center justify-center rounded-sm border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#334155] hover:bg-slate-50"
        >
          Batal
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#EA580C] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Menyimpan...' : 'Simpan Unit'}
        </button>
      </div>
    </form>
  );
}
