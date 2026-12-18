// What the API Access module tells integrators: the endpoint reference shown on
// the Documentation tab and written into the downloadable guide. One source, so
// the two never drift apart. Mirrors backend/app/api/routes/public_api.py.

import { API_URL } from "@/lib/api";

export type ApiEndpointDoc = {
  method: "GET";
  path: string;
  scope: string;
  summary: string;
  params: { name: string; description: string }[];
};

export const API_ENDPOINTS: ApiEndpointDoc[] = [
  {
    method: "GET",
    path: "/employees",
    scope: "employees",
    summary: "List employees, ordered by ID.",
    params: [
      { name: "q", description: "Match on name or employee ID." },
      { name: "office", description: "Exact office, e.g. PH Eastwood." },
      { name: "department", description: "Exact department." },
      { name: "status", description: "Active, Resigned or Terminated." },
      { name: "limit", description: "1 to 500 (default 100)." },
      { name: "offset", description: "Rows to skip, for paging (default 0)." },
    ],
  },
  {
    method: "GET",
    path: "/employees/{id}",
    scope: "employees",
    summary: "One employee by ID, e.g. TGO-1001.",
    params: [],
  },
  {
    method: "GET",
    path: "/employees/{id}/photo",
    scope: "employees",
    summary:
      "The employee's photo as an image file (JPEG, PNG, GIF or WebP). A photo saved as a web link redirects (307) to that link instead. 404 when they have no photo.",
    params: [],
  },
  {
    method: "GET",
    path: "/awards",
    scope: "awards",
    summary: "List recognition awards, newest first.",
    params: [
      { name: "employee_id", description: "Only this employee's awards." },
      { name: "limit", description: "1 to 500 (default 100)." },
      { name: "offset", description: "Rows to skip, for paging (default 0)." },
    ],
  },
];

export const STATUS_MEANINGS: { code: string; meaning: string }[] = [
  { code: "200", meaning: "Success." },
  { code: "401", meaning: "The key is missing, wrong, revoked or expired." },
  { code: "403", meaning: "The key is valid but does not have access to that dataset." },
  { code: "404", meaning: "That record does not exist." },
  { code: "422", meaning: "A query parameter was invalid (for example limit above 500)." },
];

/** The address integrators should call: the backend's own origin, not this site's
 * /backend proxy path when the app is reached through it. */
export function publicApiBase(): string {
  const base = API_URL.startsWith("http")
    ? API_URL
    : `${typeof window !== "undefined" ? window.location.origin : ""}${API_URL}`;
  return `${base.replace(/\/$/, "")}/public/v1`;
}

export function curlExample(base: string, key = "YOUR_API_KEY"): string {
  return `curl "${base}/employees?status=Active&limit=50" \\\n  -H "Authorization: Bearer ${key}"`;
}

export function fetchExample(base: string, key = "YOUR_API_KEY"): string {
  return [
    `const res = await fetch("${base}/employees?status=Active&limit=50", {`,
    `  headers: { Authorization: "Bearer ${key}" },`,
    `});`,
    `const employees = await res.json();`,
  ].join("\n");
}

export type ApiFieldGroup = {
  title: string;
  fields: { name: string; type: string; description: string }[];
};

/** Every field on an employee record, grouped like the Edit Employee form.
 * Mirrors backend/app/schemas/employee.py's EmployeeRead. */
export const EMPLOYEE_FIELDS: ApiFieldGroup[] = [
  {
    title: "Personal information",
    fields: [
      { name: "id", type: "string", description: "Employee ID, e.g. TGO-1001." },
      { name: "name", type: "string", description: "Full name." },
      { name: "preferred_name", type: "string | null", description: "Preferred name or nickname." },
      { name: "phone", type: "string | null", description: "Phone number." },
      { name: "personal_email", type: "string | null", description: "Personal email address." },
      { name: "birthday", type: "date | null", description: "Birthday (YYYY-MM-DD)." },
      { name: "address", type: "string | null", description: "Residential address." },
      {
        name: "photo_url",
        type: "string | null",
        description:
          "Employee photo: a web link, or the image itself as a data: URL when it was uploaded. Use GET /employees/{id}/photo to get it as an image file.",
      },
    ],
  },
  {
    title: "Employment",
    fields: [
      { name: "office", type: "string", description: "PH Eastwood or CO Medellin." },
      { name: "department", type: "string", description: "Department." },
      { name: "position", type: "string", description: "Job title." },
      { name: "level", type: "string", description: "Career level; empty when not set." },
      { name: "employment_type", type: "string | null", description: "e.g. Full-time, Contract." },
      { name: "work_arrangement", type: "string | null", description: "Onsite, Remote or Hybrid." },
      { name: "supervisor", type: "string | null", description: "Supervisor's name." },
      { name: "job_offer_date", type: "date | null", description: "Date the job offer was made." },
      { name: "start_date", type: "date", description: "First day of work." },
      { name: "status", type: "string", description: "Active, Resigned or Terminated." },
      { name: "source_type", type: "string | null", description: "How the hire was sourced." },
    ],
  },
  {
    title: "Company accounts",
    fields: [
      { name: "tgo_email", type: "string | null", description: "TGO work email address." },
      { name: "lms_email", type: "string | null", description: "LMS email address, if any." },
      { name: "vonage_extension", type: "string | null", description: "Vonage phone extension." },
    ],
  },
  {
    title: "Emergency contact",
    fields: [
      { name: "emergency_contact_name", type: "string | null", description: "Contact's name." },
      {
        name: "emergency_contact_relationship",
        type: "string | null",
        description: "Relationship to the employee.",
      },
      { name: "emergency_contact_number", type: "string | null", description: "Contact's number." },
    ],
  },
  {
    title: "Offboarding",
    fields: [
      { name: "exit_date", type: "date | null", description: "Last day, once they have left." },
      {
        name: "reason_for_separation",
        type: "string | null",
        description: "Why they left.",
      },
      { name: "hr_remarks", type: "string | null", description: "HR notes on the exit." },
    ],
  },
  {
    title: "Record",
    fields: [
      { name: "created_at", type: "datetime", description: "When the record was added." },
      { name: "updated_at", type: "datetime", description: "When the record last changed." },
    ],
  },
];

export function photoCurlExample(base: string, key = "YOUR_API_KEY"): string {
  return `curl -L "${base}/employees/TGO-1001/photo" \\\n  -H "Authorization: Bearer ${key}" \\\n  -o TGO-1001.jpg`;
}

export const SAMPLE_EMPLOYEE = `{
  "id": "TGO-1001",
  "name": "Juan Dela Cruz",
  "preferred_name": "Juan",
  "phone": "09171234567",
  "personal_email": "juan.delacruz@example.com",
  "birthday": "1994-06-12",
  "address": "123 Sample St, Quezon City",
  "photo_url": "https://example.com/photos/tgo-1001.jpg",
  "office": "PH Eastwood",
  "department": "Operations",
  "position": "Team Lead",
  "level": "L3",
  "employment_type": "Full-time",
  "work_arrangement": "Onsite",
  "supervisor": "Maria Santos",
  "job_offer_date": "2023-01-15",
  "start_date": "2023-02-01",
  "status": "Active",
  "source_type": "Referral",
  "tgo_email": "juan.delacruz@tgocorp.com",
  "lms_email": null,
  "vonage_extension": "1204",
  "emergency_contact_name": "Ana Dela Cruz",
  "emergency_contact_relationship": "Spouse",
  "emergency_contact_number": "09179876543",
  "exit_date": null,
  "reason_for_separation": null,
  "hr_remarks": null,
  "created_at": "2023-01-15T09:30:00Z",
  "updated_at": "2026-12-10T14:05:00Z"
}`;
