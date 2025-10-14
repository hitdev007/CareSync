import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Search, Loader2 } from "lucide-react";
import type { Procedure } from "@shared/schema";

const authorizationSchema = z.object({
  patientMemberId: z.string().min(1, "Patient member ID is required"),
  procedureId: z.string().min(1, "Please select a procedure"),
  urgency: z.enum(["routine", "urgent", "emergent"]),
  clinicalJustification: z.string().min(20, "Clinical justification must be at least 20 characters"),
  diagnosisCodes: z.string().min(1, "At least one diagnosis code is required"),
  requestedDate: z.string().min(1, "Requested date is required"),
  serviceDate: z.string().optional(),
});

type AuthorizationFormData = z.infer<typeof authorizationSchema>;

export default function ProviderSubmitAuth() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [procedureSearch, setProcedureSearch] = useState("");

  const form = useForm<AuthorizationFormData>({
    resolver: zodResolver(authorizationSchema),
    defaultValues: {
      patientMemberId: "",
      procedureId: "",
      urgency: "routine",
      clinicalJustification: "",
      diagnosisCodes: "",
      requestedDate: new Date().toISOString().split('T')[0],
      serviceDate: "",
    },
  });

  const { data: procedures = [] } = useQuery<Procedure[]>({
    queryKey: ["/api/procedures"],
  });

  const submitMutation = useMutation({
    mutationFn: async (data: AuthorizationFormData) => {
      const diagnosisArray = data.diagnosisCodes.split(",").map(code => code.trim());
      return await apiRequest("/api/authorizations", "POST", {
        ...data,
        diagnosisCodes: diagnosisArray,
      });
    },
    onSuccess: () => {
      toast({
        title: "Authorization submitted",
        description: "The prior authorization request has been submitted for review.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/authorizations"] });
      setLocation("/provider");
    },
    onError: (error: Error) => {
      toast({
        title: "Submission failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredProcedures = procedures.filter(proc => 
    procedureSearch === "" || 
    proc.description.toLowerCase().includes(procedureSearch.toLowerCase()) ||
    proc.code.toLowerCase().includes(procedureSearch.toLowerCase()) ||
    proc.category.toLowerCase().includes(procedureSearch.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Submit Prior Authorization</h1>
        <p className="text-muted-foreground mt-1">
          Request authorization for medical procedures and services
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Authorization Request</CardTitle>
          <CardDescription>
            Complete all required fields to submit a prior authorization request
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit((data) => submitMutation.mutate(data))} className="space-y-6">
              <FormField
                control={form.control}
                name="patientMemberId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Patient Member ID</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter patient's insurance member ID" 
                        {...field} 
                        data-testid="input-patient-member-id"
                      />
                    </FormControl>
                    <FormDescription>
                      The patient's unique member identification number
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="procedureId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Procedure</FormLabel>
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search procedures..."
                          value={procedureSearch}
                          onChange={(e) => setProcedureSearch(e.target.value)}
                          className="pl-9"
                          data-testid="input-procedure-search"
                        />
                      </div>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-procedure">
                            <SelectValue placeholder="Select a procedure" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {filteredProcedures.map((proc) => (
                            <SelectItem key={proc.id} value={proc.id}>
                              <div className="flex flex-col">
                                <span className="font-medium">{proc.code} - {proc.description}</span>
                                <span className="text-xs text-muted-foreground">{proc.category}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="urgency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Urgency Level</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-urgency">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="routine">Routine</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                        <SelectItem value="emergent">Emergent</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="clinicalJustification"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Clinical Justification</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Provide detailed clinical rationale for this procedure..."
                        className="min-h-32"
                        {...field}
                        data-testid="textarea-clinical-justification"
                      />
                    </FormControl>
                    <FormDescription>
                      Include relevant clinical findings, medical history, and necessity for the procedure
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="diagnosisCodes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Diagnosis Codes (ICD-10)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="E.g., M25.561, M17.11 (comma-separated)"
                        {...field}
                        data-testid="input-diagnosis-codes"
                      />
                    </FormControl>
                    <FormDescription>
                      Enter all relevant ICD-10 diagnosis codes, separated by commas
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="requestedDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Requested Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-requested-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="serviceDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Planned Service Date (Optional)</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-service-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex gap-3 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLocation("/provider")}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitMutation.isPending}
                  data-testid="button-submit-authorization"
                >
                  {submitMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Submit Authorization
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
