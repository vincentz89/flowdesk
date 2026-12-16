"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Navbar } from "@/components/layout/navbar";
import { CopyButton } from "@/components/ui/copy-button";
import { executeGraphQL } from "@/lib/graphql/client";
import {
  REQUEST_PRIORITIES,
  SERVICE_CATEGORIES,
  submitRequestSchema,
  type SubmitRequestFormValues,
  type SubmitRequestInput,
} from "@/lib/validation/request.schema";

const SUBMIT_REQUEST_MUTATION = `
  mutation SubmitRequest($input: SubmitRequestInput!) {
    submitRequest(input: $input) {
      success
      requestId
      message
    }
  }
`;

const inputBaseClass =
  "mt-1.5 w-full rounded-lg border-2 border-[#475569] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0A1128] placeholder:text-[#334155] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30";

const labelClass = "block text-sm font-bold text-[#0A1128]";

export default function RequestSubmissionPage() {
  const [confirmation, setConfirmation] = useState<{
    requestId: string;
    message: string;
  } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SubmitRequestFormValues, unknown, SubmitRequestInput>({
    resolver: zodResolver(submitRequestSchema),
    defaultValues: {
      fullName: "",
      email: "",
      company: "",
      serviceCategory: "Web Development",
      subject: "",
      description: "",
      priority: "NORMAL",
      additionalInfo: "",
      website: "",
    },
  });

  async function onSubmit(values: SubmitRequestInput) {
    setServerError(null);
    try {
      const data = await executeGraphQL<{
        submitRequest: { success: boolean; requestId: string; message: string };
      }>(SUBMIT_REQUEST_MUTATION, { input: values });

      setConfirmation({
        requestId: data.submitRequest.requestId,
        message: data.submitRequest.message,
      });
      reset();
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Unable to submit request."
      );
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0A1128]">
      <Navbar active="request" />

      <main className="px-6 py-12">
        {confirmation ? (
          <div className="mx-auto max-w-xl rounded-2xl border-2 border-[#0A1128] bg-white p-8 shadow-sm">
            <span className="inline-block rounded-full border border-[#064E3B] bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#064E3B]">
              Request Recorded
            </span>
            <h1 className="mt-4 text-2xl font-bold text-[#0A1128]">
              Your service request has been saved
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#334155]">
              {confirmation.message}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-[#475569] bg-[#F8FAFC] p-4">
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-[#334155]">
                  Reference Number
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-[#0A1128]">
                  {confirmation.requestId}
                </p>
              </div>
              <CopyButton value={confirmation.requestId} label="Copy Request ID" />
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/track?ref=${encodeURIComponent(confirmation.requestId)}`}
                className="rounded-lg bg-[#1E40AF] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
              >
                Track Request
              </Link>
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="rounded-lg border-2 border-[#0A1128] bg-white px-5 py-2.5 text-sm font-semibold text-[#0A1128] transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
              >
                Submit Another
              </button>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-2xl rounded-2xl border-2 border-slate-300 bg-white p-8 shadow-sm">
            <div className="border-b border-slate-200 pb-5">
              <h1 className="text-2xl font-bold text-[#0A1128]">
                Submit Service Request
              </h1>
              <p className="mt-1.5 text-sm text-[#334155]">
                Complete the fields below to log your request and receive a tracking reference ID.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
                {...register("website")}
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="fullName" className={labelClass}>
                    Full Name <span className="text-[#991B1B]">*</span>
                  </label>
                  <input
                    id="fullName"
                    placeholder="e.g., Jane Doe"
                    {...register("fullName")}
                    className={inputBaseClass}
                  />
                  {errors.fullName && (
                    <p role="alert" className="mt-1.5 text-xs font-semibold text-[#991B1B]">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className={labelClass}>
                    Email Address <span className="text-[#991B1B]">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    placeholder="e.g., jane@company.com"
                    {...register("email")}
                    className={inputBaseClass}
                  />
                  {errors.email && (
                    <p role="alert" className="mt-1.5 text-xs font-semibold text-[#991B1B]">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <div>
                  <label htmlFor="company" className={labelClass}>
                    Company Name
                  </label>
                  <input
                    id="company"
                    placeholder="e.g., Acme Corp"
                    {...register("company")}
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label htmlFor="serviceCategory" className={labelClass}>
                    Service Category <span className="text-[#991B1B]">*</span>
                  </label>
                  <select
                    id="serviceCategory"
                    {...register("serviceCategory")}
                    className={inputBaseClass}
                  >
                    {SERVICE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="priority" className={labelClass}>
                    Priority
                  </label>
                  <select
                    id="priority"
                    {...register("priority")}
                    className={inputBaseClass}
                  >
                    {REQUEST_PRIORITIES.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="subject" className={labelClass}>
                  Subject <span className="text-[#991B1B]">*</span>
                </label>
                <input
                  id="subject"
                  placeholder="Short summary of what you need"
                  {...register("subject")}
                  className={inputBaseClass}
                />
                {errors.subject && (
                  <p role="alert" className="mt-1.5 text-xs font-semibold text-[#991B1B]">
                    {errors.subject.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="description" className={labelClass}>
                  Description <span className="text-[#991B1B]">*</span>
                </label>
                <textarea
                  id="description"
                  rows={4}
                  placeholder="Describe your technical requirements, timeline, or issue details..."
                  {...register("description")}
                  className={inputBaseClass}
                />
                {errors.description && (
                  <p role="alert" className="mt-1.5 text-xs font-semibold text-[#991B1B]">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="additionalInfo" className={labelClass}>
                  Additional Information (Optional)
                </label>
                <textarea
                  id="additionalInfo"
                  rows={2}
                  placeholder="Any links, environment details, or preferred contact window"
                  {...register("additionalInfo")}
                  className={inputBaseClass}
                />
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="rounded-lg border-2 border-[#991B1B] bg-red-50 p-3.5 text-sm font-semibold text-[#7F1D1D]"
                >
                  {serverError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-[#1E40AF] py-3 text-sm font-bold text-white transition hover:bg-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Submitting Request..." : "Submit Service Request"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}