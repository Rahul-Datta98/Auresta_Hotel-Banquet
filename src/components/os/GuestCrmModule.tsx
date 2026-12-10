import React, { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  MessageCircle,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CorporateAccount,
  GuestVipTier,
  IdProofType,
  Salutation,
} from '../../types/hotel';
import { useAurestaStore } from '../../store/useAurestaStore';
import { formatINR } from '../../utils/hotelLogic';

export function GuestCrmModule() {
  const { state, upsertGuestProfile, addCorporateAccount, openWhatsAppModal } = useAurestaStore();

  const [tab, setTab] = useState<'guests' | 'corporate'>('guests');
  const [search, setSearch] = useState('');
  const [vipFilter, setVipFilter] = useState<'All' | GuestVipTier>('All');
  const [toast, setToast] = useState<string | null>(null);

  // Add Guest Profile state
  const [gSalutation, setGSalutation] = useState<Salutation>('Mr.');
  const [gName, setGName] = useState('');
  const [gPhone, setGPhone] = useState('');
  const [gEmail, setGEmail] = useState('');
  const [gIdType, setGIdType] = useState<IdProofType>('Aadhaar Card');
  const [gIdNum, setGIdNum] = useState('');
  const [gVip, setGVip] = useState<GuestVipTier>('Gold');
  const [gCompany, setGCompany] = useState('');
  const [gGstin, setGGstin] = useState('');
  const [gPrefs, setGPrefs] = useState('');

  // Add Corporate Account state
  const [cName, setCName] = useState('');
  const [cType, setCType] = useState<CorporateAccount['accountType']>('Corporate');
  const [cContact, setCContact] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cGstin, setCGstin] = useState('');
  const [cDiscount, setCDiscount] = useState('12');
  const [cLimit, setCLimit] = useState('250000');

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.guestProfiles.filter((g) => {
      if (vipFilter !== 'All' && g.vipTier !== vipFilter) return false;
      if (
        q &&
        !g.fullName.toLowerCase().includes(q) &&
        !g.phone.includes(q) &&
        !(g.companyName?.toLowerCase().includes(q) ?? false)
      ) {
        return false;
      }
      return true;
    });
  }, [state.guestProfiles, search, vipFilter]);

  const handleAddGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim() || !gPhone.trim()) return;
    upsertGuestProfile({
      salutation: gSalutation,
      fullName: gName.trim(),
      phone: gPhone.trim(),
      email: gEmail.trim() || 'guest@hotelauresta.in',
      nationality: 'Indian',
      idProofType: gIdType,
      idProofNumber: gIdNum.trim() || 'Verified at Desk',
      vipTier: gVip,
      companyName: gCompany.trim() || undefined,
      companyGstin: gGstin.trim().toUpperCase() || undefined,
      totalStays: 1,
      lifetimeSpend: 0,
      lastVisit: state.businessDate,
      preferences: gPrefs.trim() || 'Recorded via Guest CRM',
    });
    setToast(`Saved ${gSalutation} ${gName.trim()} (${gVip}) to Guest CRM`);
    setGName('');
    setGPhone('');
    setGEmail('');
    setGIdNum('');
    setGCompany('');
    setGGstin('');
    setGPrefs('');
  };

  const handleAddCorporate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim() || !cGstin.trim()) return;
    addCorporateAccount({
      companyName: cName.trim(),
      accountType: cType,
      contactPerson: cContact.trim() || 'Travel Desk',
      phone: cPhone.trim() || '+91 98620 00000',
      email: cEmail.trim() || 'desk@company.in',
      gstin: cGstin.trim().toUpperCase(),
      negotiatedDiscountPct: Math.max(0, Number(cDiscount) || 0),
      creditLimit: Math.max(50000, Number(cLimit) || 100000),
      outstandingBalance: 0,
      status: 'Active',
    });
    setToast(`Registered B2B Account: ${cName.trim()} (${cDiscount}% contracted rate)`);
    setCName('');
    setCContact('');
    setCPhone('');
    setCEmail('');
    setCGstin('');
  };

  const handleVipGreeting = (guestName: string, phone: string, vipTier: GuestVipTier) => {
    openWhatsAppModal({
      title: `VIP Concierge Greeting · ${guestName}`,
      recipientName: guestName,
      recipientPhone: phone,
      triggerType: 'CRM VIP Concierge Greeting',
      message: [
        `*HOTEL AURESTA & BANQUET HALL — ${vipTier.toUpperCase()} CONCIERGE*`,
        `Warm greetings, ${guestName}!`,
        `As a valued ${vipTier} member of Hotel Auresta Agartala, you enjoy priority suite upgrades, complimentary airport transfer, and 15% privilege at The Auresta Kitchen.`,
        `Reply to reserve your upcoming stay or private dining salon directly with zero commission.`,
        `Concierge Desk: +91 98620 44500`,
      ].join('\n'),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#C8A24A]/20">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A24A]">
            Guest CRM, VIP Loyalty &amp; B2B Corporate Credit Ledger
          </p>
          <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
            Guest History Profiles &amp; Corporate / Travel Agent Accounts
          </h2>
        </div>

        <div className="flex items-center gap-2 bg-[#141416] p-1 border border-[#C8A24A]/25">
          <button
            type="button"
            onClick={() => setTab('guests')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium whitespace-nowrap ${
              tab === 'guests'
                ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                : 'text-[#F8F5F0]/75 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Guest Directory ({state.guestProfiles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('corporate')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium whitespace-nowrap ${
              tab === 'corporate'
                ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                : 'text-[#F8F5F0]/75 hover:text-white'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            Corporate &amp; TA ({state.corporateAccounts.length})
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3.5 bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* TAB 1: GUEST HISTORY DIRECTORY */}
      {tab === 'guests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#F8F5F0]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search guest name, phone, or company..."
                  aria-label="Search guest profiles"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0]"
                />
              </div>
              {(['All', 'Platinum VIP', 'Gold', 'Silver', 'Standard'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setVipFilter(tier)}
                  className={`px-3 py-2 text-xs border ${
                    vipFilter === tier
                      ? 'bg-[#C8A24A] text-[#0A0A0B] border-[#C8A24A] font-semibold'
                      : 'bg-[#141416] text-[#F8F5F0]/70 border-white/15'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredGuests.map((g) => (
                <div
                  key={g.id}
                  className="bg-[#141416] border border-white/10 p-5 flex flex-wrap items-start justify-between gap-4 text-xs"
                >
                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-serif text-xl text-[#F8F5F0]">
                        {/^(Mr\.|Ms\.|Mrs\.|Dr\.|Prof\.)/i.test(g.fullName) || g.fullName.includes('&')
                          ? g.fullName
                          : `${g.salutation} ${g.fullName}`}
                      </h4>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0A0A0B] border border-[#C8A24A]/40 text-[10px] text-[#E6CA7E] uppercase tracking-wider">
                        <Award className="w-3 h-3" />
                        {g.vipTier}
                      </span>
                    </div>
                    <p className="text-[#F8F5F0]/70 font-mono">
                      {g.phone} · {g.email} · {g.idProofType}: {g.idProofNumber}
                    </p>
                    {g.companyName && (
                      <p className="text-emerald-300/90">
                        {g.companyName}
                        {g.companyGstin ? ` · GSTIN: ${g.companyGstin}` : ''}
                      </p>
                    )}
                    <p className="text-[#F8F5F0]/55 italic">Preferences: {g.preferences}</p>
                  </div>

                  <div className="text-right space-y-2 shrink-0 tabular-nums">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#F8F5F0]/50">
                        Lifetime Spend ({g.totalStays} Stays)
                      </p>
                      <p className="font-mono text-lg font-semibold text-[#C8A24A]">
                        {formatINR(g.lifetimeSpend)}
                      </p>
                      <p className="text-[10px] text-[#F8F5F0]/45">Last Visit: {g.lastVisit}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleVipGreeting(g.fullName, g.phone, g.vipTier)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#C8A24A]/45 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#0A0A0B] text-[11px] font-semibold uppercase tracking-wider"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp VIP
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Guest Profile Form */}
          <form
            onSubmit={handleAddGuest}
            className="lg:col-span-4 bg-[#141416] border border-[#C8A24A]/25 p-5 space-y-3 text-xs"
          >
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A24A] flex items-center gap-2">
              <UserPlus className="w-3.5 h-3.5" />
              Add Guest Profile to CRM
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Title</label>
                <select
                  value={gSalutation}
                  onChange={(e) => setGSalutation(e.target.value as Salutation)}
                  className="w-full px-2 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  <option value="Mr.">Mr.</option>
                  <option value="Ms.">Ms.</option>
                  <option value="Mrs.">Mrs.</option>
                  <option value="Dr.">Dr.</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[#F8F5F0]/65 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  value={gPhone}
                  onChange={(e) => setGPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">VIP Tier</label>
                <select
                  value={gVip}
                  onChange={(e) => setGVip(e.target.value as GuestVipTier)}
                  className="w-full px-2 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  <option value="Standard">Standard</option>
                  <option value="Silver">Silver</option>
                  <option value="Gold">Gold</option>
                  <option value="Platinum VIP">Platinum VIP</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Email</label>
              <input
                type="email"
                value={gEmail}
                onChange={(e) => setGEmail(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">ID Proof</label>
                <select
                  value={gIdType}
                  onChange={(e) => setGIdType(e.target.value as IdProofType)}
                  className="w-full px-2 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  <option value="Aadhaar Card">Aadhaar</option>
                  <option value="Passport">Passport</option>
                  <option value="Driving License">DL</option>
                  <option value="PAN Card">PAN</option>
                </select>
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">ID Number</label>
                <input
                  type="text"
                  value={gIdNum}
                  onChange={(e) => setGIdNum(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Company</label>
                <input
                  type="text"
                  value={gCompany}
                  onChange={(e) => setGCompany(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">GSTIN</label>
                <input
                  type="text"
                  value={gGstin}
                  onChange={(e) => setGGstin(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono uppercase"
                />
              </div>
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Stay Preferences</label>
              <input
                type="text"
                placeholder="Pillow choice, dietary notes, suite floor..."
                value={gPrefs}
                onChange={(e) => setGPrefs(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 bg-[#C8A24A] text-[#0A0A0B] font-semibold uppercase tracking-[0.14em] hover:bg-[#E6CA7E]"
            >
              Save Guest Profile
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: CORPORATE & TRAVEL AGENT ACCOUNTS */}
      {tab === 'corporate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            {state.corporateAccounts.map((acc) => {
              const utilPct = Math.min(
                100,
                Math.round((acc.outstandingBalance / Math.max(1, acc.creditLimit)) * 100)
              );
              return (
                <div
                  key={acc.id}
                  className="bg-[#141416] border border-white/10 p-5 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 bg-[#0A0A0B] border border-[#C8A24A]/35 text-[#E6CA7E]">
                          {acc.accountType}
                        </span>
                        <span className="text-emerald-400 text-[10px] uppercase">
                          {acc.status}
                        </span>
                      </div>
                      <h4 className="font-serif text-xl text-[#F8F5F0] mt-1">{acc.companyName}</h4>
                      <p className="text-[#F8F5F0]/65 mt-0.5">
                        {acc.contactPerson} · {acc.phone} · {acc.email}
                      </p>
                      <p className="font-mono text-[11px] text-emerald-300 mt-1">
                        GSTIN: {acc.gstin}
                      </p>
                    </div>

                    <div className="text-right tabular-nums">
                      <p className="text-[10px] uppercase tracking-wider text-[#F8F5F0]/50">
                        Negotiated Contract Rate
                      </p>
                      <p className="font-mono text-lg font-semibold text-[#C8A24A]">
                        {acc.negotiatedDiscountPct}% OFF BAR
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-1.5">
                    <div className="flex justify-between text-[11px] tabular-nums">
                      <span className="text-[#F8F5F0]/60">
                        Outstanding AR: <strong className="text-[#F8F5F0]">{formatINR(acc.outstandingBalance)}</strong>
                      </span>
                      <span className="text-[#F8F5F0]/55">
                        Credit Limit: {formatINR(acc.creditLimit)} ({utilPct}% used)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#0A0A0B] overflow-hidden">
                      <div
                        className="h-full bg-[#C8A24A]"
                        style={{ width: `${Math.max(4, utilPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddCorporate}
            className="lg:col-span-4 bg-[#141416] border border-[#C8A24A]/25 p-5 space-y-3 text-xs"
          >
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A24A]">
              Add Corporate / Travel Agent Account
            </p>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Organization Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Tripura Power Corp Ltd."
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              />
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Account Segment</label>
              <select
                value={cType}
                onChange={(e) => setCType(e.target.value as CorporateAccount['accountType'])}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              >
                <option value="Corporate">Corporate</option>
                <option value="Travel Agent">Travel Agent</option>
                <option value="Government / PSU">Government / PSU</option>
              </select>
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Contact Person</label>
              <input
                type="text"
                value={cContact}
                onChange={(e) => setCContact(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Phone</label>
                <input
                  type="tel"
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Email</label>
                <input
                  type="email"
                  value={cEmail}
                  onChange={(e) => setCEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Corporate GSTIN *</label>
              <input
                type="text"
                required
                placeholder="16AABCT0001K1Z2"
                value={cGstin}
                onChange={(e) => setCGstin(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono uppercase"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Discount %</label>
                <input
                  type="number"
                  value={cDiscount}
                  onChange={(e) => setCDiscount(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Credit Limit ₹</label>
                <input
                  type="number"
                  value={cLimit}
                  onChange={(e) => setCLimit(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              data-testid="add-corporate-btn"
              className="w-full py-3 bg-[#C8A24A] text-[#0A0A0B] font-semibold uppercase tracking-[0.14em] hover:bg-[#E6CA7E]"
            >
              Create Corporate Account
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
