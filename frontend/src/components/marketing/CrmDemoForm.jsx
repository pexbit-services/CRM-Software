import { useState } from 'react';
import { marketingApi } from '../../api';
import {
  DEMO_CURRENT_METHODS,
  DEMO_INDUSTRIES,
  DEMO_MONTHLY_LEADS,
  DEMO_TEAM_SIZES,
} from '../../constants/marketingContent';

const INITIAL = {
  fullName: '',
  businessName: '',
  mobile: '',
  industry: '',
  salesTeamSize: '',
  monthlyLeads: '',
  currentMethod: '',
};

function isValidIndianMobile(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  const ten =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length > 10
        ? digits.slice(-10)
        : digits;
  return /^[6-9]\d{9}$/.test(ten);
}

export default function CrmDemoForm({ id = 'demo' }) {
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);
  const [submitError, setSubmitError] = useState('');

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      next.fullName = 'Enter your full name';
    }
    if (!form.businessName.trim() || form.businessName.trim().length < 2) {
      next.businessName = 'Enter your business name';
    }
    if (!isValidIndianMobile(form.mobile)) {
      next.mobile = 'Enter a valid 10-digit Indian mobile (starts with 6–9)';
    }
    if (!form.industry) next.industry = 'Select your industry';
    if (!form.salesTeamSize) next.salesTeamSize = 'Select team size';
    if (!form.monthlyLeads) next.monthlyLeads = 'Select monthly lead volume';
    if (!form.currentMethod) next.currentMethod = 'Select how you manage leads today';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSuccess(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await marketingApi.submitDemoRequest({
        fullName: form.fullName.trim(),
        businessName: form.businessName.trim(),
        mobile: form.mobile.trim(),
        industry: form.industry,
        salesTeamSize: form.salesTeamSize,
        monthlyLeads: form.monthlyLeads,
        currentMethod: form.currentMethod,
      });
      setSuccess(
        res.data?.message ||
          'Demo request received. Our team will contact you on WhatsApp or phone shortly.'
      );
      setForm(INITIAL);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Could not submit right now. Please try again or email support.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="mkt-demo-form mkt-demo-form--success" id={id}>
        <div className="mkt-demo-form__success" role="status">
          <h3>You are on the list</h3>
          <p>{success}</p>
          <button
            type="button"
            className="mkt-btn mkt-btn--ghost mkt-btn--sm"
            onClick={() => setSuccess(null)}
          >
            Submit another request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="mkt-demo-form" id={id} onSubmit={onSubmit} noValidate>
      <div className="mkt-demo-form__grid">
        <label className="mkt-demo-form__field">
          <span>
            Full Name <i aria-hidden="true">*</i>
          </span>
          <input
            type="text"
            name="fullName"
            autoComplete="name"
            value={form.fullName}
            onChange={(e) => setField('fullName', e.target.value)}
            aria-invalid={Boolean(errors.fullName)}
          />
          {errors.fullName && <em>{errors.fullName}</em>}
        </label>

        <label className="mkt-demo-form__field">
          <span>
            Business Name <i aria-hidden="true">*</i>
          </span>
          <input
            type="text"
            name="businessName"
            autoComplete="organization"
            value={form.businessName}
            onChange={(e) => setField('businessName', e.target.value)}
            aria-invalid={Boolean(errors.businessName)}
          />
          {errors.businessName && <em>{errors.businessName}</em>}
        </label>

        <label className="mkt-demo-form__field">
          <span>
            Mobile Number <i aria-hidden="true">*</i>
          </span>
          <div className="mkt-demo-form__phone">
            <span className="mkt-demo-form__prefix">+91</span>
            <input
              type="tel"
              name="mobile"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="10-digit mobile"
              value={form.mobile}
              onChange={(e) => setField('mobile', e.target.value.replace(/[^\d\s+-]/g, ''))}
              aria-invalid={Boolean(errors.mobile)}
            />
          </div>
          {errors.mobile && <em>{errors.mobile}</em>}
        </label>

        <label className="mkt-demo-form__field">
          <span>
            Industry <i aria-hidden="true">*</i>
          </span>
          <select
            name="industry"
            value={form.industry}
            onChange={(e) => setField('industry', e.target.value)}
            aria-invalid={Boolean(errors.industry)}
          >
            <option value="">Select industry</option>
            {DEMO_INDUSTRIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {errors.industry && <em>{errors.industry}</em>}
        </label>

        <label className="mkt-demo-form__field">
          <span>Sales Team Size</span>
          <select
            name="salesTeamSize"
            value={form.salesTeamSize}
            onChange={(e) => setField('salesTeamSize', e.target.value)}
            aria-invalid={Boolean(errors.salesTeamSize)}
          >
            <option value="">Select size</option>
            {DEMO_TEAM_SIZES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {errors.salesTeamSize && <em>{errors.salesTeamSize}</em>}
        </label>

        <label className="mkt-demo-form__field">
          <span>Monthly Leads</span>
          <select
            name="monthlyLeads"
            value={form.monthlyLeads}
            onChange={(e) => setField('monthlyLeads', e.target.value)}
            aria-invalid={Boolean(errors.monthlyLeads)}
          >
            <option value="">Select volume</option>
            {DEMO_MONTHLY_LEADS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {errors.monthlyLeads && <em>{errors.monthlyLeads}</em>}
        </label>

        <fieldset className="mkt-demo-form__field mkt-demo-form__field--full">
          <legend>Current Lead Management Method</legend>
          <div className="mkt-demo-form__radios" role="radiogroup">
            {DEMO_CURRENT_METHODS.map((item) => (
              <label key={item} className="mkt-demo-form__radio">
                <input
                  type="radio"
                  name="currentMethod"
                  value={item}
                  checked={form.currentMethod === item}
                  onChange={() => setField('currentMethod', item)}
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
          {errors.currentMethod && <em>{errors.currentMethod}</em>}
        </fieldset>
      </div>

      {submitError && (
        <p className="mkt-demo-form__error" role="alert">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        className="mkt-btn mkt-btn--gold mkt-demo-form__submit"
        disabled={submitting}
      >
        {submitting ? 'Submitting…' : 'Schedule My CRM Demo'}
      </button>
    </form>
  );
}
