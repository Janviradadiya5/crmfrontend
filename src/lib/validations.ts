import { z } from 'zod';

// User/Invite validation
export const userInviteSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  first_name: z.string().min(2, 'First name must be at least 2 characters'),
  last_name: z.string().min(2, 'Last name must be at least 2 characters'),
  role_id: z.string().min(1, 'Please select a role for this user'),
});

export type UserInviteForm = z.infer<typeof userInviteSchema>;

export const userUpdateSchema = z.object({
  first_name: z.string().min(2, 'First name must be at least 2 characters'),
  last_name: z.string().min(2, 'Last name must be at least 2 characters'),
  phone: z.string().optional(),
  role_id: z.string().min(1, 'Please select a role'),
  email_signature: z.string().optional(),
});

export type UserUpdateForm = z.infer<typeof userUpdateSchema>;

// Password validation (8+ chars, uppercase, lowercase, number)
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: passwordSchema,
});

export type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

// ─────────────────────────────────────────
// COMPANY — mandatory: Name, Industry
// ─────────────────────────────────────────
export const companySchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  industry: z.string().min(1, 'Please select an industry'),
  website: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  address: z.object({
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zip: z.string().optional(),
    country: z.string().optional(),
  }).optional(),
  annual_revenue: z.string().optional(),
});

export type CompanyForm = z.infer<typeof companySchema>;

// ─────────────────────────────────────────
// CUSTOMER — mandatory: First Name, Last Name, Email
// ─────────────────────────────────────────
export const customerSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().min(1, 'Email is required'),
  phone: z.string().optional(),
  company_id: z.string().optional(),
  job_title: z.string().optional(),
  status: z.enum(['Active', 'Inactive']).optional(),
  owner_id: z.string().optional(),
  address: z.object({
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zip: z.string().optional(),
    country: z.string().optional(),
  }).optional(),
});

export type CustomerForm = z.infer<typeof customerSchema>;

// ─────────────────────────────────────────
// CONTACT — mandatory: First Name, Last Name, Email
// ─────────────────────────────────────────
export const contactSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().min(1, 'Email is required'),
  phone: z.string().optional(),
  job_title: z.string().optional(),
  company_id: z.string().optional(),
  is_primary: z.boolean().optional(),
});

export type ContactForm = z.infer<typeof contactSchema>;

// ─────────────────────────────────────────
// LEAD — mandatory: First Name, Last Name, Email OR Phone
// ─────────────────────────────────────────
export const leadSchema = z.object({
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  company_name: z.string().optional(),
  title: z.string().optional(),
  score: z.number().optional(),
  status: z.string().optional(),
  source: z.string().optional(),
  owner_id: z.string().optional(),
}).superRefine((data, ctx) => {
  if (!data.first_name || data.first_name.trim().length === 0) {
    ctx.addIssue({
      path: ['first_name'],
      code: z.ZodIssueCode.custom,
      message: 'First name is required',
    });
  }
  if (!data.last_name || data.last_name.trim().length === 0) {
    ctx.addIssue({
      path: ['last_name'],
      code: z.ZodIssueCode.custom,
      message: 'Last name is required',
    });
  }
  if (!data.source || data.source.trim().length === 0) {
    ctx.addIssue({
      path: ['source'],
      code: z.ZodIssueCode.custom,
      message: 'Source is required',
    });
  }
  const hasEmail = data.email && data.email.trim().length > 0;
  const hasPhone = data.phone && data.phone.trim().length > 0;
  if (!hasEmail && !hasPhone) {
    ctx.addIssue({
      path: ['email'],
      code: z.ZodIssueCode.custom,
      message: 'Email or Phone is required',
    });
    ctx.addIssue({
      path: ['phone'],
      code: z.ZodIssueCode.custom,
      message: 'Email or Phone is required',
    });
  }
});

export type LeadForm = z.infer<typeof leadSchema>;

// ─────────────────────────────────────────
// DEAL — mandatory: Name, Stage, Amount, Expected Close Date, Company
// ─────────────────────────────────────────
export const dealSchema = z.object({
  name: z.string().optional(),
  amount: z.string().optional(),
  stage: z.enum(['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']).optional(),
  expected_close_date: z.string().optional(),
  company_id: z.string().optional(),
  probability: z.string().optional(),
  customer_id: z.string().optional(),
  owner_id: z.string().optional(),
  lost_reason: z.string().optional(),
}).superRefine((data, ctx) => {
  if (!data.name || data.name.trim().length === 0) {
    ctx.addIssue({
      path: ['name'],
      code: z.ZodIssueCode.custom,
      message: 'Deal name is required',
    });
  }
  if (!data.amount || data.amount.trim().length === 0) {
    ctx.addIssue({
      path: ['amount'],
      code: z.ZodIssueCode.custom,
      message: 'Deal amount is required',
    });
  }
  if (!data.stage) {
    ctx.addIssue({
      path: ['stage'],
      code: z.ZodIssueCode.custom,
      message: 'Please select a deal stage',
    });
  }
  if (data.stage === 'Lost') {
    if (!data.lost_reason || data.lost_reason.trim().length === 0) {
      ctx.addIssue({
        path: ['lost_reason'],
        code: z.ZodIssueCode.custom,
        message: 'Lost reason is required when stage is Lost',
      });
    }
  }
  if (!data.expected_close_date || data.expected_close_date.trim().length === 0) {
    ctx.addIssue({
      path: ['expected_close_date'],
      code: z.ZodIssueCode.custom,
      message: 'Expected close date is required',
    });
  }
  if (!data.company_id || data.company_id.trim().length === 0) {
    ctx.addIssue({
      path: ['company_id'],
      code: z.ZodIssueCode.custom,
      message: 'Please select an associated company',
    });
  }
});

export type DealForm = z.infer<typeof dealSchema>;

// ─────────────────────────────────────────
// INVOICE — mandatory: Customer, Due Date, ≥1 Line Item
// ─────────────────────────────────────────
export const invoiceSchema = z.object({
  customer_id: z.string().min(1, 'Please select a customer'),
  quotation_id: z.string().optional(),
  deal_id: z.string().optional(),
  due_date: z.string().min(1, 'Due date is required'),
  discount_amount: z.string().optional(),
  recurrence_rule: z.string().optional(),
  line_items: z.array(z.object({
    product_service_id: z.string().optional(),
    item_name: z.string().min(1, 'Item name is required'),
    quantity: z.string().min(1, 'Quantity is required'),
    unit_price: z.string().min(1, 'Unit price is required'),
    tax_rate: z.string().optional(),
  })).min(1, 'Please add at least one line item'),
});

export type InvoiceForm = z.infer<typeof invoiceSchema>;

// ─────────────────────────────────────────
// QUOTATION — mandatory: Customer, Valid Until, ≥1 Line Item
// ─────────────────────────────────────────
export const quotationSchema = z.object({
  customer_id: z.string().min(1, 'Please select a customer'),
  deal_id: z.string().optional(),
  valid_until: z.string().min(1, 'Valid until date is required'),
  discount_amount: z.string().optional(),
  line_items: z.array(z.object({
    product_service_id: z.string().optional(),
    item_name: z.string().min(1, 'Item name is required'),
    quantity: z.string().min(1, 'Quantity is required'),
    unit_price: z.string().min(1, 'Unit price is required'),
  })).min(1, 'Please add at least one line item'),
});

export type QuotationForm = z.infer<typeof quotationSchema>;

// ─────────────────────────────────────────
// TASK — mandatory: Title, Status, Assigned To, Due Date
// ─────────────────────────────────────────
export const taskSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  due_date: z.string().optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(),
  status: z.enum(['Pending', 'In Progress', 'Completed']).optional(),
  assigned_to: z.string().optional(),
  related_to_type: z.enum(['Lead', 'Customer', 'Deal', 'Ticket']).optional(),
  related_to_id: z.string().optional(),
  recurrence_rule: z.union([z.enum(['Daily', 'Weekly', 'Monthly']), z.literal('')]).optional(),
}).superRefine((data, ctx) => {
  if (!data.title || data.title.trim().length === 0) {
    ctx.addIssue({
      path: ['title'],
      code: z.ZodIssueCode.custom,
      message: 'Task title is required',
    });
  }
  if (!data.due_date || data.due_date.trim().length === 0) {
    ctx.addIssue({
      path: ['due_date'],
      code: z.ZodIssueCode.custom,
      message: 'Due date is required',
    });
  }
  if (!data.assigned_to || data.assigned_to.trim().length === 0) {
    ctx.addIssue({
      path: ['assigned_to'],
      code: z.ZodIssueCode.custom,
      message: 'Please assign this task to a team member',
    });
  }
  if (!data.related_to_type) {
    ctx.addIssue({
      path: ['related_to_type'],
      code: z.ZodIssueCode.custom,
      message: 'Please select a related record type',
    });
  }
  if (!data.related_to_id || data.related_to_id.trim().length === 0) {
    ctx.addIssue({
      path: ['related_to_id'],
      code: z.ZodIssueCode.custom,
      message: 'Please select the related record',
    });
  }
  if (!data.status) {
    ctx.addIssue({
      path: ['status'],
      code: z.ZodIssueCode.custom,
      message: 'Please select a status',
    });
  }
});

export type TaskForm = z.infer<typeof taskSchema>;

// ─────────────────────────────────────────
// TICKET — mandatory: Subject, Description, Priority, Status, Customer
// ─────────────────────────────────────────
export const ticketSchema = z.object({
  subject: z.string().optional(),
  description: z.string().optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(),
  status: z.enum(['Open', 'In Progress', 'Resolved', 'Closed']).optional(),
  customer_id: z.string().optional(),
  assigned_to: z.string().optional(),
}).superRefine((data, ctx) => {
  if (!data.subject || data.subject.trim().length === 0) {
    ctx.addIssue({
      path: ['subject'],
      code: z.ZodIssueCode.custom,
      message: 'Subject is required',
    });
  }
  if (!data.description || data.description.trim().length === 0) {
    ctx.addIssue({
      path: ['description'],
      code: z.ZodIssueCode.custom,
      message: 'Please provide a description',
    });
  }
  if (!data.priority) {
    ctx.addIssue({
      path: ['priority'],
      code: z.ZodIssueCode.custom,
      message: 'Please select a priority level',
    });
  }
  if (!data.status) {
    ctx.addIssue({
      path: ['status'],
      code: z.ZodIssueCode.custom,
      message: 'Please select a status',
    });
  }
  if (!data.customer_id || data.customer_id.trim().length === 0) {
    ctx.addIssue({
      path: ['customer_id'],
      code: z.ZodIssueCode.custom,
      message: 'Please select a customer for this ticket',
    });
  }
});

export type TicketForm = z.infer<typeof ticketSchema>;
