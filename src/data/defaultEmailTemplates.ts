// Default professional email templates to seed from frontend
// Users can click "Load Default Templates" in Settings > Email Templates
//
// ─────────────────────────────────────────────────────────────────────────
// IMPORTANT — RENDERING ENGINE
// ─────────────────────────────────────────────────────────────────────────
// The backend renders body_html/body_text with Jinja2 (see
// app/services/email_service.py: `Template(template.body_html).render(**template_vars)`).
// Jinja2 syntax is NOT Handlebars — this file previously used
// {{#if x}}...{{/if}}, {{#each items}}...{{/each}}, and {{x || 'y'}},
// none of which are valid Jinja2 and would have raised a
// TemplateSyntaxError (or sent the raw "{{#if ...}}" text) the moment
// any of these templates were actually used. All templates below use
// real Jinja2 syntax:
//   {% if var %} ... {% endif %}
//   {% for item in items %} ... {{ item.field }} ... {% endfor %}
//   {{ var or 'fallback' }}
//
// ─────────────────────────────────────────────────────────────────────────
// VARIABLES THAT ARE ACTUALLY AVAILABLE TODAY
// ─────────────────────────────────────────────────────────────────────────
// - company_name  → comes from TenantSettingsResponse.company_name (real)
// - logo_url      → comes from TenantSettingsResponse.branding.logo_url (real)
// - Everything else (first_name, invoice_number, due_date, etc.) must be
//   passed in as `template_vars` by whatever calls send_email() — either
//   an automation action's configured template_vars, or (once built) the
//   manual Send Email composer pre-filling them from the record being
//   emailed. Every variable below degrades gracefully (`or 'fallback'`)
//   if it isn't supplied, so a template never renders broken — but for
//   real data to show up, the caller must actually pass these values.
// - company_address / company_phone are NOT currently fields on
//   TenantSettingsResponse. They're left in the footer with a graceful
//   fallback so nothing breaks, but for them to ever show real data,
//   add `company_address` / `company_phone` to TenantSettingsResponse
//   and Settings > Company tab (small, well-contained backend+frontend
//   addition — same pattern as company_name).
// - unsubscribe_link / year are not auto-injected anywhere yet — pass
//   them in template_vars (e.g. year can be computed by the caller,
//   unsubscribe_link should point to a real unsubscribe endpoint once
//   one exists).
//
// ─────────────────────────────────────────────────────────────────────────
// DESIGN
// ─────────────────────────────────────────────────────────────────────────
// Rewritten to a plain, professional, logo-first style (no gradients, no
// emoji, one muted accent color used only for the button) — the kind of
// transactional email a real SaaS product sends, not a marketing blast.

export interface DefaultTemplate {
  name: string;
  subject: string;
  body_html: string;
  body_text: string;
  category: string;
  description: string;
  audience: 'customer' | 'internal';
}

// Shared header: logo if set, else plain company name as a wordmark.
// class="email-header" lets the mobile media query in shell() shrink its padding.
const HEADER = `<tr>
  <td class="email-header" style="padding:32px 40px 24px 40px;border-bottom:1px solid #e5e7eb;">
    {% if logo_url %}
    <img src="{{ logo_url }}" alt="{{ company_name or 'Company' }}" style="max-height:36px;display:block;">
    {% else %}
    <span style="font-size:18px;font-weight:700;color:#111827;letter-spacing:-0.3px;">{{ company_name or 'Our Company' }}</span>
    {% endif %}
  </td>
</tr>`;

// Shared footer: company identity + copyright + unsubscribe, all optional/graceful.
const FOOTER = `<tr>
  <td class="email-footer" style="padding:24px 40px 32px 40px;border-top:1px solid #e5e7eb;">
    <p style="font-size:12px;color:#9ca3af;margin:0 0 4px 0;line-height:1.6;">
      {{ company_name or 'Our Company' }}{% if company_address %} &nbsp;·&nbsp; {{ company_address }}{% endif %}{% if company_phone %} &nbsp;·&nbsp; {{ company_phone }}{% endif %}
    </p>
    <p style="font-size:12px;color:#9ca3af;margin:0;">
      © {{ year or '2026' }} {{ company_name or 'Our Company' }}. All rights reserved.
      {% if unsubscribe_link %} &nbsp;·&nbsp; <a href="{{ unsubscribe_link }}" style="color:#9ca3af;text-decoration:underline;">Unsubscribe</a>{% endif %}
    </p>
  </td>
</tr>`;

const FOOTER_TEXT = `
--
{{ company_name or 'Our Company' }}{% if company_address %} | {{ company_address }}{% endif %}{% if company_phone %} | {{ company_phone }}{% endif %}
© {{ year or '2026' }} {{ company_name or 'Our Company' }}. All rights reserved.
{% if unsubscribe_link %}Unsubscribe: {{ unsubscribe_link }}{% endif %}`;

// Shared HTML shell — every template drops its body content into {BODY}.
// Mobile handling:
//  - viewport meta + width:100% !important on the container is the core trick
//    (fixed 600px table collapses to the phone's real width instead of
//    forcing horizontal scroll/zoom).
//  - Every section (header/body/footer) gets its own class so padding can
//    shrink independently on small screens without breaking desktop layout.
//  - .email-button becomes a full-width, easier-to-tap block on mobile.
//  - .email-line-items (the quotation table) drops to a smaller font and
//    tighter padding on mobile since it's the widest content on the page.
//  - color-scheme/supported-color-schemes meta tags stop Apple Mail /
//    some Android clients from auto-inverting colors in dark mode, which
//    would otherwise wreck this light, white-background design.
function shell(bodyContent: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<style>
  body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
  table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
  img { border: 0; line-height: 100%; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }

  @media only screen and (max-width: 600px) {
    .email-container { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; border-left: 0 !important; border-right: 0 !important; }
    .email-header, .email-footer { padding-left: 20px !important; padding-right: 20px !important; }
    .email-cell { padding: 24px 20px !important; }
    .email-button-link { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
    .email-line-items { font-size: 12px !important; }
    .email-line-items td { padding: 5px 0 !important; }
    .fact-table td { padding: 5px 0 !important; font-size: 13px !important; }
  }
</style>
</head>
<body style="font-family:Helvetica,Arial,sans-serif;background:#f3f4f6;margin:0;padding:24px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;">
    <tr>
      <td align="center">
        <table role="presentation" class="email-container" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;">
          ${HEADER}
          <tr>
            <td class="email-cell" style="padding:32px 40px;">
              ${bodyContent}
            </td>
          </tr>
          ${FOOTER}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Shared button — one muted accent color, no gradients. Full-width on mobile
// via .email-button-link (see media query above) so it's easy to tap.
function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px 0;">
    <tr><td style="border-radius:6px;background:#111827;">
      <a href="${href}" class="email-button-link" style="background:#111827;color:#ffffff;padding:12px 28px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block;">${label}</a>
    </td></tr>
  </table>`;
}

// Shared "fact table" — label/value rows, used for order/invoice/ticket summaries.
// class="fact-table" lets rows tighten up on small screens.
function factTable(rowsHtml: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;margin:20px 0;">
    <tr><td style="padding:16px 20px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="fact-table" style="font-size:14px;">
        ${rowsHtml}
      </table>
    </td></tr>
  </table>`;
}

function factRow(label: string, value: string, emphasize = false): string {
  return `<tr>
    <td style="padding:6px 0;color:#6b7280;">${label}</td>
    <td style="padding:6px 0;color:${emphasize ? '#111827;font-weight:700;font-size:15px' : '#111827;font-weight:600'};text-align:right;">${value}</td>
  </tr>`;
}

export const DEFAULT_EMAIL_TEMPLATES: DefaultTemplate[] = [
  // ── Lead Management ──────────────────────────────────────────────────────
  {
    category: 'Lead Management',
    name: 'Welcome New Lead',
    description: 'Send when a new lead is created',
    audience: 'customer',
    subject: 'Welcome to {{ company_name or "our company" }}',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ first_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Thank you for reaching out to {{ company_name or 'our company' }}. We've received your inquiry and our team will contact you shortly.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        If you have any additional information to share, feel free to reply to this email.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        We look forward to working with you.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:24px 0 0 0;">
        Best regards,<br>{{ company_name or 'Our Company' }}
      </p>`),
    body_text: `Hi {{ first_name or 'there' }},

Thank you for reaching out to {{ company_name or 'our company' }}. We've received your inquiry and our team will contact you shortly.

If you have any additional information to share, feel free to reply to this email.

We look forward to working with you.

Best regards,
{{ company_name or 'Our Company' }}
${FOOTER_TEXT}`,
  },
  {
    category: 'Lead Management',
    name: 'Follow-Up After Meeting',
    description: 'Send after a sales meeting or call',
    audience: 'customer',
    subject: 'Following up on our conversation, {{ first_name or "there" }}',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ first_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Thanks for taking the time to speak with us. As promised, here's a quick recap:
      </p>
      {% if meeting_summary %}
      <div style="border-left:3px solid #d1d5db;padding:4px 0 4px 16px;margin:0 0 16px 0;">
        <p style="margin:0;font-size:14px;color:#374151;line-height:1.6;">{{ meeting_summary }}</p>
      </div>
      {% endif %}
      {% if next_step_1 %}
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 8px 0;font-weight:600;">Next steps:</p>
      <ul style="color:#374151;font-size:14px;line-height:1.8;padding-left:20px;margin:0 0 8px 0;">
        <li>{{ next_step_1 }}</li>
        {% if next_step_2 %}<li>{{ next_step_2 }}</li>{% endif %}
      </ul>
      {% endif %}
      {% if proposal_link %}${button('{{ proposal_link }}', 'View Proposal')}{% endif %}
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:24px 0 0 0;">
        Best regards,<br>{{ sender_name or 'Our Team' }}<br>{{ company_name or 'Our Company' }}
      </p>`),
    body_text: `Hi {{ first_name or 'there' }},

Thanks for taking the time to speak with us. As promised, here's a quick recap:
{% if meeting_summary %}
{{ meeting_summary }}
{% endif %}
{% if next_step_1 %}
Next steps:
- {{ next_step_1 }}
{% if next_step_2 %}- {{ next_step_2 }}{% endif %}
{% endif %}
{% if proposal_link %}View proposal: {{ proposal_link }}{% endif %}

Best regards,
{{ sender_name or 'Our Team' }}
{{ company_name or 'Our Company' }}
${FOOTER_TEXT}`,
  },
  {
    category: 'Lead Management',
    name: 'Lead Re-engagement',
    description: 'Re-engage cold or inactive leads',
    audience: 'customer',
    subject: 'Still Interested?',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ first_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        We wanted to follow up and see if you're still interested in {{ company_name or 'our company' }}.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        If you'd like to continue the conversation or have any questions, just reply to this email. We'd be happy to help.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Looking forward to hearing from you.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:24px 0 0 0;">
        Best regards,<br>{{ company_name or 'Our Company' }}
      </p>`),
    body_text: `Hi {{ first_name or 'there' }},

We wanted to follow up and see if you're still interested in {{ company_name or 'our company' }}.

If you'd like to continue the conversation or have any questions, just reply to this email. We'd be happy to help.

Looking forward to hearing from you.

Best regards,
{{ company_name or 'Our Company' }}
${FOOTER_TEXT}`,
  },
  {
    category: 'Lead Management',
    name: 'Lead Assigned',
    description: 'Internal notification when a new lead is assigned to a salesperson',
    audience: 'internal',
    subject: 'New lead assigned to you — {{ lead_name or "New Lead" }}',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ owner_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        A new lead has been assigned to you. Please follow up as soon as possible.
      </p>
      ${factTable(
        factRow('Name', "{{ lead_name or 'Not specified' }}") +
        `{% if company_name_lead %}${factRow('Company', '{{ company_name_lead }}')}{% endif %}` +
        `{% if lead_email %}${factRow('Email', '{{ lead_email }}')}{% endif %}` +
        `{% if lead_phone %}${factRow('Phone', '{{ lead_phone }}')}{% endif %}`
      )}
      {% if lead_link %}${button('{{ lead_link }}', 'View Lead')}{% endif %}`),
    body_text: `Hi {{ owner_name or 'there' }},

A new lead has been assigned to you. Please follow up as soon as possible.

Name: {{ lead_name or 'Not specified' }}
{% if company_name_lead %}Company: {{ company_name_lead }}{% endif %}
{% if lead_email %}Email: {{ lead_email }}{% endif %}
{% if lead_phone %}Phone: {{ lead_phone }}{% endif %}
{% if lead_link %}View lead: {{ lead_link }}{% endif %}`,
  },

  // ── Sales ─────────────────────────────────────────────────────────────────
  {
    category: 'Sales',
    name: 'Quotation Sent',
    description: 'Send when a quotation is issued to a customer',
    audience: 'customer',
    subject: 'Your quotation #{{ quotation_number }} from {{ company_name or "our company" }}',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ first_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        I hope you're doing well.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Please find attached Quotation #{{ quotation_number }} for your review. The quotation includes the pricing and details for the requested products/services.
      </p>
      ${factTable(
        factRow('Quotation Number', '#{{ quotation_number }}') +
        `{% if issue_date %}${factRow('Quotation Date', '{{ issue_date }}')}{% endif %}` +
        `{% if expiry_date %}${factRow('Valid Until', '{{ expiry_date }}')}{% endif %}` +
        factRow('Total Amount', "{{ currency_symbol or '$' }}{{ total_amount }}", true)
      )}
      {% if line_items %}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="email-line-items" style="font-size:13px;margin:0 0 16px 0;border-collapse:collapse;">
        <tr style="border-bottom:1px solid #e5e7eb;">
          <td style="padding:6px 0;color:#6b7280;font-weight:600;">Item</td>
          <td style="padding:6px 0;color:#6b7280;font-weight:600;text-align:right;">Qty</td>
          <td style="padding:6px 0;color:#6b7280;font-weight:600;text-align:right;">Price</td>
          <td style="padding:6px 0;color:#6b7280;font-weight:600;text-align:right;">Total</td>
        </tr>
        {% for item in line_items %}
        <tr style="border-bottom:1px solid #f3f4f6;">
          <td style="padding:6px 0;color:#111827;">{{ item.item_name }}</td>
          <td style="padding:6px 0;color:#111827;text-align:right;">{{ item.quantity }}</td>
          <td style="padding:6px 0;color:#111827;text-align:right;">{{ currency_symbol or '$' }}{{ item.unit_price }}</td>
          <td style="padding:6px 0;color:#111827;text-align:right;">{{ currency_symbol or '$' }}{{ item.line_total }}</td>
        </tr>
        {% endfor %}
      </table>
      {% endif %}
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Please review the quotation and let us know if you have any questions or require any modifications. If everything looks good, you can confirm your acceptance, and we'll proceed with the next steps.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Thank you for the opportunity to work with you. We look forward to your response.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:24px 0 0 0;">
        Best regards,<br>{{ company_name or 'Our Company' }}
      </p>`),
    body_text: `Hi {{ first_name or 'there' }},

I hope you're doing well.

Please find attached Quotation #{{ quotation_number }} for your review. The quotation includes the pricing and details for the requested products/services.

Quotation Details:

Quotation Number: #{{ quotation_number }}
{% if issue_date %}Quotation Date: {{ issue_date }}{% endif %}
{% if expiry_date %}Valid Until: {{ expiry_date }}{% endif %}
Total Amount: {{ currency_symbol or '$' }}{{ total_amount }}
{% if line_items %}
Line items:
{% for item in line_items %}
- {{ item.item_name }} | Qty: {{ item.quantity }} | Price: {{ currency_symbol or '$' }}{{ item.unit_price }} | Total: {{ currency_symbol or '$' }}{{ item.line_total }}
{% endfor %}
{% endif %}

Please review the quotation and let us know if you have any questions or require any modifications. If everything looks good, you can confirm your acceptance, and we'll proceed with the next steps.

Thank you for the opportunity to work with you. We look forward to your response.

Best regards,
{{ company_name or 'Our Company' }}
${FOOTER_TEXT}`,
  },
  {
    category: 'Sales',
    name: 'Deal Won — Confirmation',
    description: 'Send when a deal is marked as Won',
    audience: 'customer',
    subject: 'Deal Confirmed – Thank You!',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ first_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        We're pleased to confirm that your deal with {{ company_name or 'our company' }} has been finalized.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Thank you for choosing us. Our team will be in touch shortly with the next steps.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        If you have any questions, feel free to reply to this email.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:24px 0 0 0;">
        Best regards,<br>{{ company_name or 'Our Company' }}
      </p>`),
    body_text: `Hi {{ first_name or 'there' }},

We're pleased to confirm that your deal with {{ company_name or 'our company' }} has been finalized.

Thank you for choosing us. Our team will be in touch shortly with the next steps.

If you have any questions, feel free to reply to this email.

Best regards,
{{ company_name or 'Our Company' }}
${FOOTER_TEXT}`,
  },
  {
    category: 'Sales',
    name: 'Deal Created',
    description: 'Internal notification when a new deal/opportunity is created',
    audience: 'internal',
    subject: 'New opportunity — {{ deal_name or "New Deal" }}',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi there,</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        A new deal has been added to the pipeline.
      </p>
      ${factTable(
        factRow('Deal Name', "{{ deal_name or 'Not specified' }}") +
        `{% if deal_value %}${factRow('Value', "{{ currency_symbol or '$' }}{{ deal_value }}")}{% endif %}` +
        `{% if customer_name %}${factRow('Customer', '{{ customer_name }}')}{% endif %}` +
        `{% if expected_close_date %}${factRow('Expected Close', '{{ expected_close_date }}')}{% endif %}`
      )}
      {% if deal_link %}${button('{{ deal_link }}', 'View Deal')}{% endif %}`),
    body_text: `Hi there,

A new deal has been added to the pipeline.

Deal Name: {{ deal_name or 'Not specified' }}
{% if deal_value %}Value: {{ currency_symbol or '$' }}{{ deal_value }}{% endif %}
{% if customer_name %}Customer: {{ customer_name }}{% endif %}
{% if expected_close_date %}Expected Close: {{ expected_close_date }}{% endif %}
{% if deal_link %}View deal: {{ deal_link }}{% endif %}`,
  },

  // ── Finance ───────────────────────────────────────────────────────────────
  {
    category: 'Finance',
    name: 'Invoice Due Reminder',
    description: 'Remind customer of upcoming or overdue payment',
    audience: 'customer',
    subject: 'Payment Reminder: Invoice #{{ invoice_number }} is Overdue',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ first_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        I hope you're doing well.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        This is a friendly reminder that Invoice #{{ invoice_number }}, with a total amount of {{ currency_symbol or '$' }}{{ total_amount }}, was due on {{ due_date }} and is now overdue.
      </p>
      ${factTable(
        factRow('Invoice Number', '#{{ invoice_number }}') +
        `{% if invoice_date %}${factRow('Invoice Date', '{{ invoice_date }}')}{% endif %}` +
        factRow('Due Date', '{{ due_date }}') +
        factRow('Amount Due', "{{ currency_symbol or '$' }}{{ total_amount }}", true)
      )}
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        If you have already made the payment, please disregard this message. If not, we kindly request that you arrange payment at your earliest convenience.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        If you have any questions or are experiencing any issues with the payment, please let us know. We're happy to assist.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Thank you for your prompt attention to this matter.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:24px 0 0 0;">
        Best regards,<br>{{ company_name or 'Our Company' }}
      </p>`),
    body_text: `Hi {{ first_name or 'there' }},

I hope you're doing well.

This is a friendly reminder that Invoice #{{ invoice_number }}, with a total amount of {{ currency_symbol or '$' }}{{ total_amount }}, was due on {{ due_date }} and is now overdue.

Invoice Details:

Invoice Number: #{{ invoice_number }}
{% if invoice_date %}Invoice Date: {{ invoice_date }}{% endif %}
Due Date: {{ due_date }}
Amount Due: {{ currency_symbol or '$' }}{{ total_amount }}

If you have already made the payment, please disregard this message. If not, we kindly request that you arrange payment at your earliest convenience.

If you have any questions or are experiencing any issues with the payment, please let us know. We're happy to assist.

Thank you for your prompt attention to this matter.

Best regards,
{{ company_name or 'Our Company' }}
${FOOTER_TEXT}`,
  },
  {
    category: 'Finance',
    name: 'Invoice Payment Confirmation',
    description: 'Confirm payment received for an invoice',
    audience: 'customer',
    subject: 'Payment Received for Invoice #{{ invoice_number }}',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ first_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Thank you for your payment.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        We have successfully received your payment for Invoice #{{ invoice_number }}. We appreciate your prompt payment and are pleased to confirm that your account has been updated.
      </p>
      ${factTable(
        factRow('Invoice Number', '#{{ invoice_number }}') +
        `{% if payment_date %}${factRow('Payment Date', '{{ payment_date }}')}{% endif %}` +
        `{% if payment_method %}${factRow('Payment Method', '{{ payment_method }}')}{% endif %}` +
        factRow('Amount Received', "{{ currency_symbol or '$' }}{{ amount_paid }}", true)
      )}
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        If you have any questions or need a copy of the paid invoice or receipt, please don't hesitate to contact us.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Thank you for your business. We look forward to serving you again.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:24px 0 0 0;">
        Best regards,<br>{{ company_name or 'Our Company' }}
      </p>`),
    body_text: `Hi {{ first_name or 'there' }},

Thank you for your payment.

We have successfully received your payment for Invoice #{{ invoice_number }}. We appreciate your prompt payment and are pleased to confirm that your account has been updated.

Payment Details:

Invoice Number: #{{ invoice_number }}
{% if payment_date %}Payment Date: {{ payment_date }}{% endif %}
{% if payment_method %}Payment Method: {{ payment_method }}{% endif %}
Amount Received: {{ currency_symbol or '$' }}{{ amount_paid }}

If you have any questions or need a copy of the paid invoice or receipt, please don't hesitate to contact us.

Thank you for your business. We look forward to serving you again.

Best regards,
{{ company_name or 'Our Company' }}
${FOOTER_TEXT}`,
  },
  {
    category: 'Finance',
    name: 'Quotation Accepted',
    description: 'Internal notification when a customer accepts a quotation',
    audience: 'internal',
    subject: 'Quotation {{ quotation_number }} accepted',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ sender_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        The customer has accepted your quotation.
      </p>
      ${factTable(
        factRow('Quotation ID', '{{ quotation_number }}') +
        `{% if customer_name %}${factRow('Client', '{{ customer_name }}')}{% endif %}` +
        `{% if quotation_value %}${factRow('Value', "{{ currency_symbol or '$' }}{{ quotation_value }}")}{% endif %}` +
        `{% if accepted_date %}${factRow('Accepted On', '{{ accepted_date }}')}{% endif %}`
      )}
      {% if quotation_link %}${button('{{ quotation_link }}', 'View Quotation')}{% endif %}`),
    body_text: `Hi {{ sender_name or 'there' }},

The customer has accepted your quotation.

Quotation ID: {{ quotation_number }}
{% if customer_name %}Client: {{ customer_name }}{% endif %}
{% if quotation_value %}Value: {{ currency_symbol or '$' }}{{ quotation_value }}{% endif %}
{% if accepted_date %}Accepted On: {{ accepted_date }}{% endif %}
{% if quotation_link %}View quotation: {{ quotation_link }}{% endif %}`,
  },
  {
    category: 'Finance',
    name: 'Invoice Sent',
    description: 'Send when an invoice is issued to a customer',
    audience: 'customer',
    subject: 'Invoice #{{ invoice_number }} from {{ company_name or "our company" }}',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ first_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        I hope you're doing well.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Please find attached Invoice #{{ invoice_number }} for the services/products provided. Below are the invoice details:
      </p>
      ${factTable(
        factRow('Invoice Number', '#{{ invoice_number }}') +
        `{% if invoice_date %}${factRow('Invoice Date', '{{ invoice_date }}')}{% endif %}` +
        `{% if due_date %}${factRow('Due Date', '{{ due_date }}')}{% endif %}` +
        factRow('Amount Due', "{{ currency_symbol or '$' }}{{ total_amount }}", true)
      )}
      {% if line_items %}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="email-line-items" style="font-size:13px;margin:0 0 16px 0;border-collapse:collapse;">
        <tr style="border-bottom:1px solid #e5e7eb;">
          <td style="padding:6px 0;color:#6b7280;font-weight:600;">Item</td>
          <td style="padding:6px 0;color:#6b7280;font-weight:600;text-align:right;">Qty</td>
          <td style="padding:6px 0;color:#6b7280;font-weight:600;text-align:right;">Price</td>
          <td style="padding:6px 0;color:#6b7280;font-weight:600;text-align:right;">Total</td>
        </tr>
        {% for item in line_items %}
        <tr style="border-bottom:1px solid #f3f4f6;">
          <td style="padding:6px 0;color:#111827;">{{ item.item_name }}</td>
          <td style="padding:6px 0;color:#111827;text-align:right;">{{ item.quantity }}</td>
          <td style="padding:6px 0;color:#111827;text-align:right;">{{ currency_symbol or '$' }}{{ item.unit_price }}</td>
          <td style="padding:6px 0;color:#111827;text-align:right;">{{ currency_symbol or '$' }}{{ item.line_total }}</td>
        </tr>
        {% endfor %}
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;margin:0 0 16px 0;border-collapse:collapse;">
        <tr>
          <td style="padding:6px 0;color:#6b7280;">Subtotal</td>
          <td style="padding:6px 0;color:#111827;text-align:right;">{{ currency_symbol or '$' }}{{ subtotal }}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#6b7280;">Tax</td>
          <td style="padding:6px 0;color:#111827;text-align:right;">{{ currency_symbol or '$' }}{{ tax_amount_display }}</td>
        </tr>
        <tr style="border-top:1px solid #e5e7eb;font-weight:700;">
          <td style="padding:6px 0;color:#111827;">Grand Total</td>
          <td style="padding:6px 0;color:#111827;text-align:right;">{{ currency_symbol or '$' }}{{ total_amount }}</td>
        </tr>
      </table>
      {% endif %}
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        We kindly request that payment be made by the due date. If you have any questions regarding this invoice or need any additional information, please feel free to contact us.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Thank you for your business. We appreciate your continued trust and look forward to working with you again.
      </p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:24px 0 0 0;">
        Best regards,<br>{{ company_name or 'Our Company' }}
      </p>`),
    body_text: `Hi {{ first_name or 'there' }},

I hope you're doing well.

Please find attached Invoice #{{ invoice_number }} for the services/products provided. Below are the invoice details:

Invoice Number: #{{ invoice_number }}
{% if invoice_date %}Invoice Date: {{ invoice_date }}{% endif %}
{% if due_date %}Due Date: {{ due_date }}{% endif %}
Amount Due: {{ currency_symbol or '$' }}{{ total_amount }}
{% if line_items %}
Line items:
{% for item in line_items %}
- {{ item.item_name }} | Qty: {{ item.quantity }} | Price: {{ currency_symbol or '$' }}{{ item.unit_price }} | Total: {{ currency_symbol or '$' }}{{ item.line_total }}
{% endfor %}

Subtotal: {{ currency_symbol or '$' }}{{ subtotal }}
Tax: {{ currency_symbol or '$' }}{{ tax_amount_display }}
Grand Total: {{ currency_symbol or '$' }}{{ total_amount }}
{% endif %}

We kindly request that payment be made by the due date. If you have any questions regarding this invoice or need any additional information, please feel free to contact us.

Thank you for your business. We appreciate your continued trust and look forward to working with you again.

Best regards,
{{ company_name or 'Our Company' }}
${FOOTER_TEXT}`,
  },

  // ── Support ───────────────────────────────────────────────────────────────
  {
    category: 'Support',
    name: 'Support Ticket Opened',
    description: 'Confirm ticket creation to the customer',
    audience: 'customer',
    subject: 'We received your request — Ticket #{{ ticket_number }}',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ first_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        We've received your support request and our team is looking into it.
      </p>
      ${factTable(
        factRow('Ticket Number', '#{{ ticket_number }}', true) +
        `{% if ticket_subject %}${factRow('Subject', '{{ ticket_subject }}')}{% endif %}` +
        `{% if ticket_priority %}${factRow('Priority', '{{ ticket_priority }}')}{% endif %}` +
        `{% if response_time %}${factRow('Expected Response', '{{ response_time }}')}{% endif %}`
      )}
      <p style="font-size:13px;color:#9ca3af;margin:16px 0 0 0;">You can reply directly to this email to add more details.</p>`),
    body_text: `Hi {{ first_name or 'there' }},

We've received your support request and our team is looking into it.

Ticket Number: #{{ ticket_number }}
{% if ticket_subject %}Subject: {{ ticket_subject }}{% endif %}
{% if ticket_priority %}Priority: {{ ticket_priority }}{% endif %}
{% if response_time %}Expected Response: {{ response_time }}{% endif %}

You can reply directly to this email to add more details.
${FOOTER_TEXT}`,
  },
  {
    category: 'Support',
    name: 'Ticket Resolved',
    description: 'Send to customer when their support ticket is marked as resolved',
    audience: 'customer',
    subject: 'Ticket #{{ ticket_number }} resolved',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ first_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        Your support ticket has been marked as resolved.
      </p>
      ${factTable(
        factRow('Ticket Number', '#{{ ticket_number }}') +
        `{% if resolution_details %}${factRow('Resolution', '{{ resolution_details }}')}{% endif %}` +
        `{% if resolved_date %}${factRow('Resolved On', '{{ resolved_date }}')}{% endif %}`
      )}
      <p style="font-size:13px;color:#9ca3af;margin:16px 0 0 0;">If anything's still not right, just reply to this email or open a new ticket.</p>`),
    body_text: `Hi {{ first_name or 'there' }},

Your support ticket has been marked as resolved.

Ticket Number: #{{ ticket_number }}
{% if resolution_details %}Resolution: {{ resolution_details }}{% endif %}
{% if resolved_date %}Resolved On: {{ resolved_date }}{% endif %}

If anything's still not right, just reply to this email or open a new ticket.
${FOOTER_TEXT}`,
  },

  // ── Productivity ──────────────────────────────────────────────────────────
  {
    category: 'Productivity',
    name: 'Task Reminder',
    description: 'Internal reminder for tasks due today',
    audience: 'internal',
    subject: 'Due today — {{ task_title or "Task" }}',
    body_html: shell(`
      <p style="font-size:15px;color:#111827;margin:0 0 16px 0;">Hi {{ assignee_name or 'there' }},</p>
      <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 16px 0;">
        A reminder that you have a task due today.
      </p>
      ${factTable(
        factRow('Title', "{{ task_title or 'Not specified' }}") +
        `{% if task_priority %}${factRow('Priority', '{{ task_priority }}')}{% endif %}` +
        `{% if due_date %}${factRow('Due Date', '{{ due_date }}')}{% endif %}` +
        `{% if task_description %}${factRow('Description', '{{ task_description }}')}{% endif %}`
      )}
      {% if task_link %}${button('{{ task_link }}', 'View Task')}{% endif %}`),
    body_text: `Hi {{ assignee_name or 'there' }},

A reminder that you have a task due today.

Title: {{ task_title or 'Not specified' }}
{% if task_priority %}Priority: {{ task_priority }}{% endif %}
{% if due_date %}Due Date: {{ due_date }}{% endif %}
{% if task_description %}Description: {{ task_description }}{% endif %}
{% if task_link %}View task: {{ task_link }}{% endif %}`,
  },
];

export const TEMPLATE_CATEGORIES = ['All', 'Lead Management', 'Sales', 'Finance', 'Support', 'Productivity'];