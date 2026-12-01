import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { ErrorAlert, Modal, RupiahInput } from '../../ui';
import { extractApiError } from '../../../services/api';
import { createVehicle, updateVehicle } from '../../../services/vehicle.service';
import type {
  EditableVehicleStatus,
  VehicleCondition,
  VehicleItem,
} from '../../../types/vehicle';

interface SpecEntry {
  key: string;
  value: string;
}

export interface VehicleFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialVehicle?: VehicleItem | null;
  onClose: () => void;
  onSuccess: (vehicle: VehicleItem, mode: 'create' | 'edit') => void;
}

function specsObjectToEntries(
  specs: Record<string, unknown> | null | undefined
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
  entries: SpecEntry[]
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

export function VehicleFormModal({
  isOpen,
  mode,
  initialVehicle,
  onClose,
  onSuccess,
}: VehicleFormModalProps) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState<VehicleCondition>('USED');
  const [catalogPrice, setCatalogPrice] = useState('');
  const [status, setStatus] = useState<EditableVehicleStatus>('DRAFT');
  const [isFeatured, setIsFeatured] = useState(false);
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

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setErrorMessage(null);
    setErrorCode(undefined);

    if (mode === 'edit' && initialVehicle) {
      setName(initialVehicle.name);
      setBrand(initialVehicle.brand);
      setModel(initialVehicle.model);
      setYear(String(initialVehicle.year));
      setCategory(initialVehicle.category);
      setCondition(initialVehicle.condition);
      setCatalogPrice(initialVehicle.catalogPrice);
      setStatus(
        initialVehicle.status === 'SOLD' ? 'AVAILABLE' : initialVehicle.status
      );
      setIsFeatured(initialVehicle.isFeatured);
      setTransmission(initialVehicle.transmission ?? '');
      setFuelType(initialVehicle.fuelType ?? '');
      setMileage(
        initialVehicle.mileage !== null && initialVehicle.mileage !== undefined
          ? String(initialVehicle.mileage)
          : ''
      );
      setColor(initialVehicle.color ?? '');
      setEngineCapacity(initialVehicle.engineCapacity ?? '');
      setDescription(initialVehicle.description ?? '');
      setSpecEntries(specsObjectToEntries(initialVehicle.specifications));
    } else {
      setName('');
      setBrand('');
      setModel('');
      setYear(String(new Date().getFullYear()));
      setCategory('');
      setCondition('USED');
      setCatalogPrice('');
      setStatus('DRAFT');
      setIsFeatured(false);
      setTransmission('');
      setFuelType('');
      setMileage('');
      setColor('');
      setEngineCapacity('');
      setDescription('');
      setSpecEntries([]);
    }
  }, [isOpen, mode, initialVehicle]);

  const handleAddSpecRow = () => {
    setSpecEntries((prev) => [...prev, { key: '', value: '' }]);
  };

  const handleRemoveSpecRow = (index: number) => {
    setSpecEntries((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleChangeSpecRow = (
    index: number,
    field: 'key' | 'value',
    nextValue: string
  ) => {
    setSpecEntries((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, [field]: nextValue } : row
      )
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setErrorCode(undefined);

    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear) || parsedYear < 1950 || parsedYear > 2100) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Tahun kendaraan harus berupa angka bulat antara 1950 dan 2100.');
      return;
    }

    if (!catalogPrice || !/^\d+$/.test(catalogPrice) || catalogPrice === '0') {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Catalog Price wajib diisi dengan nominal Rupiah positif.');
      return;
    }

    const trimmedCategory = category.trim();
    if (!trimmedCategory) {
      setErrorCode('VALIDATION_ERROR');
      setErrorMessage('Kategori kendaraan wajib diisi.');
      return;
    }

    let parsedMileage: number | null = null;
    if (mileage.trim().length > 0) {
      const m = Number(mileage.trim());
      if (!Number.isInteger(m) || m < 0) {
        setErrorCode('VALIDATION_ERROR');
        setErrorMessage('Jarak tempuh (mileage) harus berupa angka bulat >= 0.');
        return;
      }
      parsedMileage = m;
    }

    const basePayload = {
      name: name.trim(),
      brand: brand.trim(),
      model: model.trim(),
      year: parsedYear,
      category: trimmedCategory,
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
    try {
      const saved =
        mode === 'create'
          ? await createVehicle({
              ...basePayload,
              status,
            })
          : await updateVehicle(initialVehicle!.id, basePayload);
      onSuccess(saved, mode);
    } catch (err) {
      const parsed = extractApiError(
        err,
        mode === 'create'
          ? 'Gagal menambahkan kendaraan baru.'
          : 'Gagal memperbarui data kendaraan.'
      );
      setErrorCode(parsed.code);
      setErrorMessage(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? () => undefined : onClose}
      closeOnBackdrop={!submitting}
      maxWidth="2xl"
      title={mode === 'create' ? 'Tambah Kendaraan Baru' : 'Edit Data Kendaraan'}
      subtitle={
        mode === 'create'
          ? 'Isi informasi kendaraan showroom. Status awal dapat diset ke DRAFT, AVAILABLE, atau BOOKING.'
          : `Memperbarui unit ${initialVehicle?.name ?? ''}. Perubahan status dilakukan terpisah dari form ini.`
      }
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="vehicle-form"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'create' ? 'Simpan Kendaraan' : 'Simpan Perubahan'}
          </button>
        </>
      }
    >
      <form
        id="vehicle-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-5"
      >
        {errorMessage && (
          <ErrorAlert
            message={errorMessage}
            code={errorCode}
            onDismiss={() => setErrorMessage(null)}
          />
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
          <div className="md:col-span-2 lg:col-span-8">
            <label
              htmlFor="vehicle-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Nama Unit / Judul Tampilan <span className="text-rose-600">*</span>
            </label>
            <input
              id="vehicle-name"
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Hino Ranger FM 260 JD Dump Truck 2023"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="vehicle-year"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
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
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="vehicle-brand"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Brand / Merek <span className="text-rose-600">*</span>
            </label>
            <input
              id="vehicle-brand"
              type="text"
              required
              maxLength={100}
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Contoh: Hino / Mitsubishi Fuso / Isuzu"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="vehicle-model"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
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
              placeholder="Contoh: Ranger FM 260 JD / Canter FE 74 HD"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="vehicle-category"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Kategori (Teks Bebas) <span className="text-rose-600">*</span>
            </label>
            <input
              id="vehicle-category"
              type="text"
              required
              maxLength={100}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Contoh: Dump Truck, Tronton, Wingbox, Box Logistik"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="vehicle-condition"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Kondisi <span className="text-rose-600">*</span>
            </label>
            <select
              id="vehicle-condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value as VehicleCondition)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="USED">USED (Bekas)</option>
              <option value="NEW">NEW (Baru)</option>
            </select>
          </div>

          <div className="lg:col-span-4">
            <RupiahInput
              id="vehicle-catalog-price"
              label="Catalog Price (Harga Website)"
              required
              value={catalogPrice}
              onChange={setCatalogPrice}
              placeholder="150.000.000"
              helperText="Disimpan sebagai Decimal(15, 0) positif"
            />
          </div>

          {mode === 'create' ? (
            <div className="lg:col-span-4">
              <label
                htmlFor="vehicle-status"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Status Awal
              </label>
              <select
                id="vehicle-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as EditableVehicleStatus)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20"
              >
                <option value="DRAFT">DRAFT (Belum Publikasi)</option>
                <option value="AVAILABLE">AVAILABLE (Siap Jual)</option>
                <option value="BOOKING">BOOKING (Proses Booking)</option>
              </select>
            </div>
          ) : (
            <div className="lg:col-span-4">
              <div className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Status Saat Ini
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700">
                {initialVehicle?.status ?? '-'}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <input
            id="vehicle-featured"
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => setIsFeatured(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-accent focus:ring-amber-600"
          />
          <label
            htmlFor="vehicle-featured"
            className="text-sm font-medium text-slate-800"
          >
            Tandai sebagai <span className="font-semibold">Featured Vehicle</span> (tampil pada sorotan unggulan website)
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label
              htmlFor="vehicle-transmission"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Transmisi
            </label>
            <input
              id="vehicle-transmission"
              type="text"
              maxLength={100}
              value={transmission}
              onChange={(e) => setTransmission(e.target.value)}
              placeholder="MT 6-Percepatan / AT"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="vehicle-fuel"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Bahan Bakar
            </label>
            <input
              id="vehicle-fuel"
              type="text"
              maxLength={100}
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value)}
              placeholder="Solar / Diesel Euro 4"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="vehicle-mileage"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Kilometer (km)
            </label>
            <input
              id="vehicle-mileage"
              type="number"
              min={0}
              value={mileage}
              onChange={(e) => setMileage(e.target.value)}
              placeholder="Contoh: 45000"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="vehicle-color"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Warna
            </label>
            <input
              id="vehicle-color"
              type="text"
              maxLength={100}
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Contoh: Hijau Hino / Kuning"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-4">
            <label
              htmlFor="vehicle-engine"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Kapasitas Mesin
            </label>
            <input
              id="vehicle-engine"
              type="text"
              maxLength={100}
              value={engineCapacity}
              onChange={(e) => setEngineCapacity(e.target.value)}
              placeholder="Contoh: 3.908 cc / 7.684 cc"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-8">
            <label
              htmlFor="vehicle-description"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Deskripsi Unit
            </label>
            <textarea
              id="vehicle-description"
              rows={3}
              maxLength={5000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Catatan kondisi mesin, riwayat servis, kelengkapan surat, atau detail bak/karoseri..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Spesifikasi Tambahan (Opsional)
              </div>
              <p className="text-[11px] text-slate-500">
                Pasangan atribut-nilai tambahan untuk spesifikasi teknis khusus unit.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddSpecRow}
              className="inline-flex items-center gap-1 self-start rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:self-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Atribut
            </button>
          </div>

          {specEntries.length > 0 && (
            <div className="mt-3 space-y-2">
              {specEntries.map((entry, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    value={entry.key}
                    onChange={(e) =>
                      handleChangeSpecRow(idx, 'key', e.target.value)
                    }
                    placeholder="Nama atribut (mis. Pajak Berlaku)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-amber-600 sm:w-5/12"
                  />
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={entry.value}
                      onChange={(e) =>
                        handleChangeSpecRow(idx, 'value', e.target.value)
                      }
                      placeholder="Nilai (mis. Agustus 2027)"
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-amber-600"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSpecRow(idx)}
                      aria-label="Hapus atribut"
                      className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
