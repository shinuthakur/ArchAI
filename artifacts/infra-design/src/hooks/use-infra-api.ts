import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  getDesign,
  getTemplates,
  type PlotUploadInput,
  type GetTemplatesParams
} from "@workspace/api-client-react";

// Extended body type that includes geotechnical and geo fields
export type ExtendedUploadBody = PlotUploadInput & {
  projectName?: string;
  location?: string;
  district?: string;
  localAuthority?: string;
  soilType?: string;
  geoRegion?: string;
  geoState?: string;
  climate?: string;
  latitude?: number;
  longitude?: number;
};

export function useUploadPlotMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: ExtendedUploadBody) => {
      // Build FormData manually so extra geotechnical fields are included
      const formData = new FormData();
      if (data.image) formData.append("image", data.image);
      if (data.projectName) formData.append("projectName", data.projectName);
      if (data.location) formData.append("location", data.location);
      if (data.district) formData.append("district", data.district);
      if (data.localAuthority) formData.append("localAuthority", data.localAuthority);
      if (data.plotWidth !== undefined) formData.append("plotWidth", String(data.plotWidth));
      if (data.plotLength !== undefined) formData.append("plotLength", String(data.plotLength));
      if (data.plotStyle !== undefined) formData.append("plotStyle", data.plotStyle);
      if (data.tier !== undefined) formData.append("tier", data.tier);
      if (data.soilType) formData.append("soilType", data.soilType);
      if (data.geoRegion) formData.append("geoRegion", data.geoRegion);
      if (data.geoState) formData.append("geoState", data.geoState);
      if (data.climate) formData.append("climate", data.climate);
      if (data.latitude !== undefined) formData.append("latitude", String(data.latitude));
      if (data.longitude !== undefined) formData.append("longitude", String(data.longitude));

      const BASE = (import.meta as any).env?.BASE_URL?.replace(/\/$/, "") ?? "";
      const response = await fetch(`${BASE}/api/plots/upload`, {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        const error = await response.json().catch(() => null) as { message?: string } | null;
        throw new Error(error?.message || "Upload failed");
      }
      return response.json() as Promise<{
        uploadId: string;
        message: string;
        plotWidth: number;
        plotLength: number;
        plotStyle: string;
        tier: string;
      }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/plots/${data.uploadId}/design`] });
    },
  });
}

export function useDesignDetails(uploadId: string | null) {
  return useQuery({
    queryKey: [`/api/plots/${uploadId}/design`],
    queryFn: () => {
      if (!uploadId) throw new Error("Upload ID is required");
      return getDesign(uploadId);
    },
    enabled: !!uploadId,
    retry: 1,
  });
}

export function useDesignTemplates(params?: GetTemplatesParams) {
  return useQuery({
    queryKey: [`/api/templates`, params],
    queryFn: () => getTemplates(params),
  });
}
