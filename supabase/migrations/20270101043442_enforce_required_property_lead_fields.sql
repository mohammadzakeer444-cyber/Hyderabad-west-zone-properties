alter table public.property_leads
  add constraint property_leads_intent_required_check
    check (intent is not null and length(btrim(intent)) > 0),
  add constraint property_leads_category_required_check
    check (property_category is not null and length(btrim(property_category)) > 0),
  add constraint property_leads_location_required_check
    check (preferred_location is not null and length(btrim(preferred_location)) > 0),
  add constraint property_leads_budget_required_check
    check (budget is not null and length(btrim(budget)) > 0),
  add constraint property_leads_timeline_required_check
    check (buying_timeline is not null and length(btrim(buying_timeline)) > 0),
  add constraint property_leads_visit_preference_required_check
    check (site_visit_preference is not null and length(btrim(site_visit_preference)) > 0),
  add constraint property_leads_consent_required_check
    check (consent is true);
