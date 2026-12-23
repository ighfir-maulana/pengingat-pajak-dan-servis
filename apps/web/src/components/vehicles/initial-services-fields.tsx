"use client";

import {
  computeServiceNextDue,
  formatDateId,
  SERVICE_PRESETS,
  todayJakarta,
  type VehicleKind,
} from "@garage/shared";
import { Check, Plus, Trash2, Wrench } from "lucide-react";
import {
  useWatch,
  type Control,
  type UseFieldArrayReturn,
} from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { MAX_INITIAL_SERVICES, serviceDraftSchema } from "@/lib/validators/service";
import type { VehicleCreateInput } from "@/lib/validators/vehicle";

type ServicesArray = UseFieldArrayReturn<VehicleCreateInput, "services">;

// Pengingat servis opsional di formulir tambah kendaraan (PRD 6.10).
export function InitialServicesFields({
  control,
  array,
  kind,
}: {
  control: Control<VehicleCreateInput>;
  array: ServicesArray;
  kind: VehicleKind;
}) {
  const { fields, append, remove } = array;
  const full = fields.length >= MAX_INITIAL_SERVICES;

  return (
    <fieldset className="min-w-0 border-t pt-5">
      <legend className="sr-only">Pengingat servis (opsional)</legend>
      <p className="headline-sm flex items-center gap-2" aria-hidden>
        <Wrench className="size-4 shrink-0" />
        Pengingat servis (opsional)
      </p>
      <p className="body-sm text-muted-foreground mt-1">
        Pilih yang ingin diingatkan, atau lewati dan tambahkan nanti.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {SERVICE_PRESETS[kind].map((preset) => {
          const index = fields.findIndex((f) => f.presetKey === preset.key);
          const selected = index >= 0;
          return (
            <button
              key={preset.key}
              type="button"
              aria-pressed={selected}
              disabled={!selected && full}
              onClick={() =>
                selected
                  ? remove(index)
                  : append(
                      {
                        presetKey: preset.key,
                        name: preset.name,
                        intervalMonths: preset.intervalMonths,
                        lastDone: todayJakarta(),
                      },
                      { shouldFocus: false },
                    )
              }
              className={cn(
                "focus-visible:ring-ring inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50",
                selected
                  ? "bg-primary text-primary-foreground border-primary"
                  : "hover:bg-muted",
              )}
            >
              {selected ? (
                <Check className="size-4 shrink-0" aria-hidden />
              ) : (
                <Plus className="size-4 shrink-0" aria-hidden />
              )}
              {preset.name}
            </button>
          );
        })}
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-11 rounded-full border-dashed"
          disabled={full}
          onClick={() =>
            append({
              presetKey: null,
              name: "",
              intervalMonths: 6,
              lastDone: todayJakarta(),
            })
          }
        >
          <Plus aria-hidden />
          Servis lain
        </Button>
      </div>

      {fields.length > 0 ? (
        <>
          <ul className="mt-4 space-y-3">
            {fields.map((field, index) => (
              <ServiceRow
                key={field.id}
                control={control}
                index={index}
                hint={
                  SERVICE_PRESETS[kind].find((p) => p.key === field.presetKey)
                    ?.hint
                }
                custom={field.presetKey === null}
                onRemove={() => remove(index)}
              />
            ))}
          </ul>
          <p className="body-sm text-muted-foreground mt-3">
            Diingatkan H-14 dan H-1. Interval hanya patokan waktu; ikuti buku
            servis kendaraanmu bila berbeda.
          </p>
        </>
      ) : null}
    </fieldset>
  );
}

function ServiceRow({
  control,
  index,
  hint,
  custom,
  onRemove,
}: {
  control: Control<VehicleCreateInput>;
  index: number;
  hint: string | undefined;
  custom: boolean;
  onRemove: () => void;
}) {
  const item = useWatch({ control, name: `services.${index}` });
  const name = item?.name?.trim() || "Servis lain";
  const { intervalMonths, lastDone } = serviceDraftSchema.shape;
  const nextDue =
    item &&
    intervalMonths.safeParse(item.intervalMonths).success &&
    lastDone.safeParse(item.lastDone).success
      ? computeServiceNextDue(item.lastDone, item.intervalMonths)
      : null;

  return (
    <li className="space-y-3 rounded-xl border p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold break-words">{name}</p>
          {hint ? (
            <p className="body-sm text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0"
          aria-label={`Batalkan ${name}`}
          onClick={onRemove}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>

      {custom ? (
        <FormField
          control={control}
          name={`services.${index}.name`}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="label-lg">Nama servis</FormLabel>
              <FormControl>
                <Input maxLength={60} placeholder="Ganti kampas rem" {...field} />
              </FormControl>
              <FormMessage className="body-sm" />
            </FormItem>
          )}
        />
      ) : null}

      <div className="flex flex-wrap items-start gap-3">
        <FormField
          control={control}
          name={`services.${index}.intervalMonths`}
          render={({ field }) => (
            <FormItem className="min-w-0 flex-[1_1_6.25rem]">
              <FormLabel className="label-lg">Interval (bulan)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  max={120}
                  inputMode="numeric"
                  {...field}
                  value={Number.isNaN(field.value) ? "" : field.value}
                  onChange={(event) =>
                    field.onChange(event.target.valueAsNumber)
                  }
                />
              </FormControl>
              <FormMessage className="body-sm" />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`services.${index}.lastDone`}
          render={({ field }) => (
            <FormItem className="min-w-0 flex-[2_1_9.5rem]">
              <FormLabel className="label-lg">Servis terakhir</FormLabel>
              <FormControl>
                <Input type="date" max={todayJakarta()} {...field} />
              </FormControl>
              <FormMessage className="body-sm" />
            </FormItem>
          )}
        />
      </div>

      {nextDue === null ? null : nextDue < todayJakarta() ? (
        // Mesin pengingat melewati servis yang sudah lewat jatuh tempo.
        <p className="bg-status-mendesak text-status-mendesak-foreground border-status-mendesak-border body-sm rounded-md border px-3 py-2">
          Jadwalnya sudah lewat ({formatDateId(nextDue)}), jadi belum ada
          pengingat. Setelah diservis, tekan &quot;Sudah servis&quot; di halaman
          kendaraan.
        </p>
      ) : (
        <p className="body-sm text-muted-foreground">
          Servis berikutnya {formatDateId(nextDue)}
        </p>
      )}
    </li>
  );
}
