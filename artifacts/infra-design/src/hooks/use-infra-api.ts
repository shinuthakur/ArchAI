import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  uploadPlot, 
  getDesign, 
  getTemplates,
  type UploadPlotBody,
  type GetTemplatesParams
} from "@workspace/api-client-react";

// Wrap the generated hooks to ensure consistent configuration and error handling
// and export them for easy access across the app

export function useUploadPlotMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: UploadPlotBody) => uploadPlot(data),
    onSuccess: (data) => {
      // Pre-fetch or invalidate if necessary, though getDesign runs on the next page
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
