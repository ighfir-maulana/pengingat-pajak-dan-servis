"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { formatPlate, normalizePlate, todayJakarta } from "@garage/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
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
import { createVehicle, updateVehicle } from "@/lib/actions/vehicles";
import { vehicleFormSchema, type VehicleFormInput } from "@/lib/validators/vehicle";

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
  const form = useForm<VehicleFormInput>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: {
      kind: "mobil",
      label: "",
      plat: "",
      ownerName: "",
      taxDue: "",
      stnkDue: "",
      ...defaultValues,
    },
  });

  const platValue = useWatch({ control: form.control, name: "plat" });
  const taxDue = useWatch({ control: form.control, name: "taxDue" });
  const stnkDue = useWatch({ control: form.control, name: "stnkDue" });

  const today = todayJakarta();
  const normalizedPlate = platValue ? normalizePlate(platValue) : null;

  async function onSubmit(values: VehicleFormInput) {
    setServerError(null);
    const result = vehicleId
      ? await updateVehicle({ ...values, garageId, vehicleId })
      : await createVehicle({ ...values, garageId });

    if (!result.ok) {
      setServerError(result.error);
      return;
    }

    toast.success(vehicleId ? "Perubahan disimpan" : "Kendaraan disimpan");
    router.push(
      vehicleId
        ? `/garages/${garageId}/vehicles/${vehicleId}`
        : `/garages/${garageId}`,
    );
    router.refresh();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="kind"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Jenis</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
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
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="label"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Label</FormLabel>
              <FormControl>
                <Input placeholder="Beat Ibu" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="plat"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Plat nomor</FormLabel>
              <FormControl>
                <Input placeholder="L 1234 AB" autoCapitalize="characters" {...field} />
              </FormControl>
              {normalizedPlate ? (
                <p className="text-muted-foreground text-xs">
                  Disimpan sebagai {formatPlate(normalizedPlate)}
                </p>
              ) : null}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="ownerName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nama pemilik (opsional)</FormLabel>
              <FormControl>
                <Input placeholder="Nama di STNK" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="taxDue"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Jatuh tempo pajak tahunan</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              {taxDue && taxDue < today ? (
                <p className="text-destructive text-xs">
                  Tanggal sudah lewat. Kamu tetap bisa menyimpan.
                </p>
              ) : null}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="stnkDue"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Jatuh tempo STNK 5 tahunan (opsional)</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              {stnkDue && stnkDue < today ? (
                <p className="text-destructive text-xs">
                  Tanggal sudah lewat. Kamu tetap bisa menyimpan.
                </p>
              ) : null}
              <FormMessage />
            </FormItem>
          )}
        />

        {serverError ? (
          <p className="text-destructive text-sm" role="alert">
            {serverError}
          </p>
        ) : null}

        <Button
          type="submit"
          className="w-full sm:w-auto"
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
