"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  formatPlate,
  maskPlateInput,
  normalizePlate,
  todayJakarta,
} from "@garage/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InitialServicesFields } from "@/components/vehicles/initial-services-fields";
import { createVehicle, updateVehicle } from "@/lib/actions/vehicles";
import { remapServicesForKind } from "@/lib/service-draft";
import {
  vehicleCreateSchema,
  type VehicleCreateInput,
  type VehicleFormInput,
} from "@/lib/validators/vehicle";

// Peringatan tanggal sudah lewat: informational, bukan galat (DESIGN.md 5.5).
function PastDateNote() {
  return (
    <p className="bg-status-mendesak text-status-mendesak-foreground border-status-mendesak-border body-sm rounded-md border px-3 py-2">
      Tanggal sudah lewat. Kamu tetap bisa menyimpan.
    </p>
  );
}

export function VehicleForm({
  garageId,
  vehicleId,
  defaultValues,
}: {
  garageId: string;
  vehicleId?: string;
  defaultValues?: Partial<VehicleFormInput>;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<VehicleCreateInput>({
    resolver: zodResolver(vehicleCreateSchema),
    defaultValues: {
      kind: "mobil",
      label: "",
      plat: "",
      ownerName: "",
      taxDue: "",
      stnkDue: "",
      services: [],
      ...defaultValues,
    },
  });
  const services = useFieldArray({ control: form.control, name: "services" });

  const kind = useWatch({ control: form.control, name: "kind" });
  const platValue = useWatch({ control: form.control, name: "plat" });
  const taxDue = useWatch({ control: form.control, name: "taxDue" });
  const stnkDue = useWatch({ control: form.control, name: "stnkDue" });

  const today = todayJakarta();
  const normalizedPlate = platValue ? normalizePlate(platValue) : null;

  async function onSubmit(values: VehicleCreateInput) {
    setServerError(null);

    if (vehicleId) {
      const result = await updateVehicle({ ...values, garageId, vehicleId });
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      toast.success("Perubahan disimpan");
      router.push(`/garages/${garageId}/vehicles/${vehicleId}`);
      router.refresh();
      return;
    }

    const result = await createVehicle({ ...values, garageId });
    if (!result.ok) {
      setServerError(result.error);
      return;
    }
    if (result.servicesFailed) {
      toast.error(
        "Kendaraan disimpan, tetapi pengingat servis gagal. Tambahkan lagi di sini.",
      );
      router.push(`/garages/${garageId}/vehicles/${result.id}`);
    } else {
      toast.success(
        values.services.length > 0
          ? "Kendaraan dan pengingat servis disimpan"
          : "Kendaraan disimpan",
      );
      router.push(`/garages/${garageId}`);
    }
    router.refresh();
  }

  return (
    <Form {...form}>
      {/* post: bila dikirim sebelum JavaScript siap, plat tidak masuk ke URL. */}
      <form
        method="post"
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
        <FormField
          control={form.control}
          name="kind"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="label-lg">Jenis</FormLabel>
              <Select
                value={field.value}
                onValueChange={(value: VehicleCreateInput["kind"]) => {
                  const current = form.getValues("services");
                  if (current.length > 0) {
                    services.replace(
                      remapServicesForKind(current, field.value, value),
                    );
                  }
                  field.onChange(value);
                }}
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pilih jenis" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="motor">Motor</SelectItem>
                  <SelectItem value="mobil">Mobil</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage className="body-sm" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="label"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="label-lg">Label</FormLabel>
              <FormControl>
                <Input placeholder="Beat Ibu" {...field} />
              </FormControl>
              <FormMessage className="body-sm" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="plat"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="label-lg">Plat nomor</FormLabel>
              <FormControl>
                <Input
                  placeholder="B 1234 XYZ"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={11}
                  value={field.value}
                  onChange={(event) =>
                    field.onChange(maskPlateInput(event.target.value))
                  }
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                />
              </FormControl>
              <FormDescription className="body-sm">
                {normalizedPlate
                  ? `Disimpan sebagai ${formatPlate(normalizedPlate)}`
                  : "Contoh: B 1234 XYZ"}
              </FormDescription>
              <FormMessage className="body-sm" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="ownerName"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="label-lg">Nama pemilik (opsional)</FormLabel>
              <FormControl>
                <Input placeholder="Nama di STNK" {...field} />
              </FormControl>
              <FormMessage className="body-sm" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="taxDue"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="label-lg">Jatuh tempo pajak tahunan</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              {taxDue && taxDue < today ? <PastDateNote /> : null}
              <FormMessage className="body-sm" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="stnkDue"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="label-lg">
                Jatuh tempo STNK 5 tahunan (opsional)
              </FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              {stnkDue && stnkDue < today ? <PastDateNote /> : null}
              <FormMessage className="body-sm" />
            </FormItem>
          )}
        />

        {vehicleId ? null : (
          <InitialServicesFields
            control={form.control}
            array={services}
            kind={kind}
          />
        )}

        {serverError ? (
          <p className="text-destructive body-sm" role="alert">
            {serverError}
          </p>
        ) : null}

        <Button
          type="submit"
          className="h-11 w-full sm:w-auto"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting
            ? "Menyimpan..."
            : vehicleId
              ? "Simpan perubahan"
              : "Simpan kendaraan"}
        </Button>
      </form>
    </Form>
  );
}
