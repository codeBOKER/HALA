import { useState } from "react"
import type { FormEvent } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { FaGithub, FaInstagram, FaLinkedinIn, FaXTwitter } from "react-icons/fa6"
import {
  BarChart2,
  Brain,
  Building2,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  GitFork,
  Info,
  Mail,
  MapPin,
  MessageSquare,
  Minus,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Wrench,
  X,
} from "lucide-react"
import type { ContactDetail, ContactProfile } from "@/types/api"
import {
  useContactMemories,
  useSetAgent,
  useSetPersona,
  useUpdateContactProfile,
} from "@/hooks/useContacts"
import { useAgents } from "@/hooks/useAgents"
import { usePersonas } from "@/hooks/usePersonas"
import { useLeads } from "@/hooks/useLeads"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { countryFromPhone } from "@/lib/phone-country"
import { getInitials } from "./utils"

function emptyContactProfile(): ContactProfile {
  return {
    description: null,
    city: null,
    country: null,
    social_links: { x: null, linkedin: null, github: null, instagram: null },
  }
}

function profileDraft(profile: ContactProfile | undefined, country: string | null): ContactProfile {
  return {
    ...emptyContactProfile(),
    ...profile,
    country: profile?.country ?? country,
    social_links: { ...emptyContactProfile().social_links, ...profile?.social_links },
  }
}

function cleanOptionalText(value: string | null): string | null {
  return value?.trim() || null
}

interface ContactDetailsSidebarProps {
  contact: ContactDetail
  onClose: () => void
}

export function ContactDetailsSidebar({
  contact,
  onClose,
}: ContactDetailsSidebarProps) {
  const { t, i18n } = useTranslation()
  const { data: memories } = useContactMemories(contact.id)
  const { data: leads } = useLeads({ contact_id: contact.id })
  const { data: agents } = useAgents()
  const { data: personas } = usePersonas()
  const setAgent = useSetAgent(contact.id)
  const setPersona = useSetPersona(contact.id)
  const updateProfile = useUpdateContactProfile(contact.id)

  const lead = leads?.items?.[0]
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("high")
  const [actionsOpen, setActionsOpen] = useState(true)
  const [memoriesOpen, setMemoriesOpen] = useState(true)
  const [macrosOpen, setMacrosOpen] = useState(false)
  const [labels, setLabels] = useState<string[]>(["login-issue", "support"])
  const [profileEditorOpen, setProfileEditorOpen] = useState(false)
  const [profileEdit, setProfileEdit] = useState<ContactProfile>(emptyContactProfile())

  const initials = getInitials(contact.display_name ?? contact.external_id)
  const phoneForCountry = contact.wa_id
    ? `+${contact.wa_id}`
    : lead?.phone
  const inferredCountry = countryFromPhone(phoneForCountry, i18n.language)
  const country = contact.profile.country ?? inferredCountry

  const openProfileEditor = () => {
    setProfileEdit(profileDraft(contact.profile, inferredCountry))
    setProfileEditorOpen(true)
  }

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalizedProfile: ContactProfile = {
      description: cleanOptionalText(profileEdit.description),
      city: cleanOptionalText(profileEdit.city),
      country: cleanOptionalText(profileEdit.country),
      social_links: {
        x: cleanOptionalText(profileEdit.social_links.x),
        linkedin: cleanOptionalText(profileEdit.social_links.linkedin),
        github: cleanOptionalText(profileEdit.social_links.github),
        instagram: cleanOptionalText(profileEdit.social_links.instagram),
      },
    }
    updateProfile.mutate(normalizedProfile, {
      onSuccess: () => {
        toast.success(t("conversations.profileSaved"))
        setProfileEditorOpen(false)
      },
      onError: () => toast.error(t("conversations.profileSaveError")),
    })
  }

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const removeLabel = (labelToRemove: string) => {
    setLabels(labels.filter((l) => l !== labelToRemove))
  }

  const addLabel = () => {
    const newTag = prompt(t("conversations.addLabels"))
    if (newTag && !labels.includes(newTag)) {
      setLabels([...labels, newTag.trim()])
    }
  }

  const selectedAgent = agents?.find((agent) => agent.id === contact.agent_id)

  return (
    <div className="flex h-full w-full flex-col border-s border-border bg-card overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground tracking-tight">
          {t("conversations.contact")}
        </h3>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
          onClick={onClose}
          title={t("common.close")}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="p-4 space-y-5">
        {/* Contact Profile Section */}
        <div className="flex flex-col items-center text-center">
          <Avatar className="h-18 w-18 ring-2 ring-border shadow-xs mb-3">
            {contact.profile_picture_url && (
              <AvatarImage
                src={contact.profile_picture_url}
                alt={contact.display_name ?? contact.external_id}
              />
            )}
            <AvatarFallback className="bg-primary/10 text-primary text-lg font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="flex items-center justify-center gap-1.5">
            <h4 className="text-base font-semibold text-foreground">
              {lead?.name || contact.display_name || contact.external_id}
            </h4>
            <Info className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground cursor-pointer" />
            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground cursor-pointer" />
          </div>

          <p className="mt-1.5 text-xs text-muted-foreground max-w-xs leading-relaxed px-2">
            {contact.profile.description || t("conversations.noContactDescription")}
          </p>

          {/* Contact Details List */}
          <div className="mt-4 w-full rounded-xl border border-border bg-background/50 p-3 space-y-2.5 text-xs text-start">
            {/* Email */}
            {lead?.email && (
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-muted-foreground truncate">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{lead.email}</span>
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(lead.email!, "email")}
                  className="text-muted-foreground hover:text-foreground"
                  title={t("conversations.copied")}
                >
                  {copiedKey === "email" ? (
                    <Check className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            )}

            {/* Phone */}
            {(contact.wa_id || lead?.phone) && (
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-mono">{contact.wa_id || lead?.phone}</span>
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(contact.wa_id || lead?.phone || "", "phone")}
                  className="text-muted-foreground hover:text-foreground"
                  title={t("conversations.copied")}
                >
                  {copiedKey === "phone" ? (
                    <Check className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            )}

            {/* Company */}
            {typeof lead?.extra?.company === "string" && lead.extra.company && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                <span>{lead.extra.company}</span>
              </div>
            )}

            {/* Location */}
            {(contact.profile.city || country) && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>{[contact.profile.city, country].filter(Boolean).join(", ")}</span>
              </div>
            )}
          </div>

          {/* Social links are added and maintained by an admin. */}
          {Object.values(contact.profile.social_links).some(Boolean) && (
            <div className="mt-3 flex items-center justify-center gap-4 text-muted-foreground">
              {contact.profile.social_links.x && (
                <a href={contact.profile.social_links.x} target="_blank" rel="noreferrer" aria-label={t("conversations.socialX")} className="hover:text-foreground transition-colors">
                  <FaXTwitter className="h-3.5 w-3.5" />
                </a>
              )}
              {contact.profile.social_links.linkedin && (
                <a href={contact.profile.social_links.linkedin} target="_blank" rel="noreferrer" aria-label={t("conversations.socialLinkedIn")} className="hover:text-foreground transition-colors">
                  <FaLinkedinIn className="h-3.5 w-3.5" />
                </a>
              )}
              {contact.profile.social_links.github && (
                <a href={contact.profile.social_links.github} target="_blank" rel="noreferrer" aria-label={t("conversations.socialGitHub")} className="hover:text-foreground transition-colors">
                  <FaGithub className="h-3.5 w-3.5" />
                </a>
              )}
              {contact.profile.social_links.instagram && (
                <a href={contact.profile.social_links.instagram} target="_blank" rel="noreferrer" aria-label={t("conversations.socialInstagram")} className="hover:text-foreground transition-colors">
                  <FaInstagram className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          <Dialog open={profileEditorOpen} onOpenChange={setProfileEditorOpen}>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t("conversations.editContactProfile")}</DialogTitle>
              </DialogHeader>
              <form onSubmit={saveProfile} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="contact-description">{t("conversations.contactDescription")}</Label>
                  <Textarea
                    id="contact-description"
                    value={profileEdit.description ?? ""}
                    maxLength={1000}
                    onChange={(event) => setProfileEdit({ ...profileEdit, description: event.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="contact-city">{t("conversations.city")}</Label>
                    <Input
                      id="contact-city"
                      value={profileEdit.city ?? ""}
                      maxLength={100}
                      onChange={(event) => setProfileEdit({ ...profileEdit, city: event.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact-country">{t("conversations.country")}</Label>
                    <Input
                      id="contact-country"
                      value={profileEdit.country ?? ""}
                      maxLength={100}
                      onChange={(event) => setProfileEdit({ ...profileEdit, country: event.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      {t("conversations.countryFromPhoneHint")}
                    </p>
                  </div>
                </div>
                <div className="space-y-3">
                  <p className="text-sm font-medium">{t("conversations.socialLinks")}</p>
                  {([
                    ["x", "socialX"],
                    ["linkedin", "socialLinkedIn"],
                    ["github", "socialGitHub"],
                    ["instagram", "socialInstagram"],
                  ] as const).map(([key, labelKey]) => (
                    <div key={key} className="space-y-1.5">
                      <Label htmlFor={`contact-social-${key}`}>{t(`conversations.${labelKey}`)}</Label>
                      <Input
                        id={`contact-social-${key}`}
                        type="url"
                        inputMode="url"
                        value={profileEdit.social_links[key] ?? ""}
                        onChange={(event) =>
                          setProfileEdit({
                            ...profileEdit,
                            social_links: { ...profileEdit.social_links, [key]: event.target.value },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setProfileEditorOpen(false)}>
                    {t("common.cancel")}
                  </Button>
                  <Button type="submit" disabled={updateProfile.isPending}>
                    {updateProfile.isPending ? t("common.saving") : t("common.save")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* Quick Action Icons Row matching sample.webp */}
          <div className="mt-4 flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background p-1 shadow-2xs">
            <button
              type="button"
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title={t("conversations.reply")}
            >
              <MessageSquare className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={openProfileEditor}
              aria-label={t("conversations.editContactProfile")}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title={t("conversations.editContactProfile")}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title={t("conversations.branchMerge")}
            >
              <GitFork className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
              title={t("common.delete")}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Accordion: Conversation Actions */}
        <div className="border-t border-border pt-3">
          <button
            type="button"
            onClick={() => setActionsOpen(!actionsOpen)}
            className="flex w-full items-center justify-between py-1 text-xs font-semibold text-foreground tracking-tight"
          >
            <span>{t("conversations.conversationActions")}</span>
            {actionsOpen ? (
              <Minus className="h-3.5 w-3.5 text-muted-foreground" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-muted-foreground" />
            )}
          </button>

          {actionsOpen && (
            <div className="mt-3 space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                  {t("conversations.agent")}
                </label>
                <ul className="overflow-hidden rounded-lg border border-border bg-background shadow-2xs">
                  {agents?.map((agent) => (
                    <li key={agent.id}>
                      <button
                        type="button"
                        aria-pressed={agent.id === contact.agent_id}
                        disabled={setAgent.isPending}
                        onClick={() => setAgent.mutate(agent.id)}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 px-2.5 py-2 text-start transition-colors hover:bg-muted/50",
                          agent.id === contact.agent_id && "bg-primary/10 text-foreground"
                        )}
                      >
                        <span className="min-w-0 truncate font-medium">{agent.name}</span>
                        {agent.id === contact.agent_id && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                  {t("conversations.persona")}
                </label>
                <ul className="overflow-hidden rounded-lg border border-border bg-background shadow-2xs">
                  {personas?.map((persona) => (
                    <li key={persona.id}>
                      <button
                        type="button"
                        aria-pressed={persona.id === contact.persona_id}
                        disabled={setPersona.isPending}
                        onClick={() => setPersona.mutate(persona.id)}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 px-2.5 py-2 text-start transition-colors hover:bg-muted/50",
                          persona.id === contact.persona_id && "bg-primary/10 text-foreground"
                        )}
                      >
                        <span className="min-w-0 truncate font-medium">{persona.name}</span>
                        {persona.id === contact.persona_id && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
                  {t("conversations.aboutAgent")}
                </label>
                <div className="rounded-lg border border-border bg-background p-2.5 shadow-2xs">
                  <p className="font-medium text-foreground">
                    {selectedAgent?.name ?? contact.agent_name ?? t("common.loading")}
                  </p>
                  <ul className="mt-2 list-disc space-y-1 ps-4 text-muted-foreground">
                    {(selectedAgent?.instructions ?? contact.agent_instructions ?? "")
                      .split("\n")
                      .map((line) => line.replace(/^[-*]\s*/, "").trim())
                      .filter(Boolean)
                      .map((rule, index) => (
                        <li key={`rule-${index}`}>{rule}</li>
                      ))}
                    {contact.agent_tools.map((tool) => (
                      <li key={tool} className="flex items-center gap-1.5">
                        <Wrench className="h-3 w-3 shrink-0" />
                        <code className="truncate">{tool}</code>
                      </li>
                    ))}
                    {!(selectedAgent?.instructions ?? contact.agent_instructions) && !contact.agent_tools.length && (
                      <li>{t("conversations.noAgentTools")}</li>
                    )}
                  </ul>
                </div>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  {t("conversations.priority")}
                </label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between rounded-lg border border-border bg-background p-2 text-start transition-colors hover:bg-muted/50 shadow-2xs"
                    >
                      <div className="flex items-center gap-2">
                        <BarChart2 className="h-4 w-4 text-warning" />
                        <span className="font-medium text-foreground capitalize">
                          {t(`conversations.priority${priority.charAt(0).toUpperCase() + priority.slice(1)}`)}
                        </span>
                      </div>
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    {(["low", "medium", "high", "urgent"] as const).map((p) => (
                      <DropdownMenuItem
                        key={p}
                        onClick={() => setPriority(p)}
                        className="gap-2 text-xs capitalize"
                      >
                        <BarChart2
                          className={cn(
                            "h-3.5 w-3.5",
                            p === "urgent"
                              ? "text-destructive"
                              : p === "high"
                              ? "text-warning"
                              : "text-muted-foreground"
                          )}
                        />
                        <span>{t(`conversations.priority${p.charAt(0).toUpperCase() + p.slice(1)}`)}</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Conversation Labels */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    {t("conversations.conversationLabels")}
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={addLabel}
                    className="inline-flex items-center gap-1 rounded-md border border-brand/30 bg-brand/10 px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-brand/20"
                  >
                    <span>+ {t("conversations.addLabels")}</span>
                  </button>

                  {labels.map((lbl) => (
                    <span
                      key={lbl}
                      className="inline-flex items-center gap-1.5 rounded-md bg-muted/60 dark:bg-muted/40 px-2 py-1 text-[11px] font-medium text-foreground border border-border/60"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-2xs bg-brand" />
                      <span>{lbl}</span>
                      <button
                        type="button"
                        onClick={() => removeLabel(lbl)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Accordion: Macros matching sample.webp */}
        <div className="border-t border-border pt-3">
          <button
            type="button"
            onClick={() => setMacrosOpen(!macrosOpen)}
            className="flex w-full items-center justify-between py-1 text-xs font-semibold text-foreground tracking-tight"
          >
            <span>{t("conversations.macros")}</span>
            <Plus className="h-3.5 w-3.5 text-muted-foreground" />
          </button>

          {macrosOpen && (
            <div className="mt-2.5 space-y-1.5 text-xs">
              {[
                { title: t("conversations.macroGreetingTitle"), text: t("conversations.macroGreeting") },
                { title: t("conversations.macroWaitTitle"), text: t("conversations.macroWait") },
                { title: t("conversations.macroResolvedTitle"), text: t("conversations.macroResolved") },
              ].map((macro, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => copyToClipboard(macro.text, `macro_${idx}`)}
                  className="w-full rounded-lg border border-border bg-background p-2 text-start hover:bg-muted/50 transition-colors shadow-2xs"
                >
                  <p className="font-medium text-foreground">{macro.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {macro.text}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Accordion: Memories & AI Notes */}
        <div className="border-t border-border pt-3">
          <button
            type="button"
            onClick={() => setMemoriesOpen(!memoriesOpen)}
            className="flex w-full items-center justify-between py-1 text-xs font-semibold text-foreground tracking-tight"
          >
            <span className="flex items-center gap-1.5">
              <Brain className="h-3.5 w-3.5 text-brand" />
              <span>{t("conversations.memories")}</span>
            </span>
            {memoriesOpen ? (
              <Minus className="h-3.5 w-3.5 text-muted-foreground" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-muted-foreground" />
            )}
          </button>

          {memoriesOpen && (
            <div className="mt-2.5 space-y-2 text-xs">
              {!memories?.length ? (
                <p className="text-xs text-muted-foreground italic py-1">
                  {t("conversations.noMemories")}
                </p>
              ) : (
                memories.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-border bg-background p-2.5 text-xs text-foreground leading-relaxed shadow-2xs"
                  >
                    <p>{m.content}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground font-mono">
                      {new Date(m.created_at + "Z").toLocaleDateString(i18n.language)}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
