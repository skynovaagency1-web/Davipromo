import { useState } from 'react';
import type { FormEvent } from 'react';
import { Mail, Send } from 'lucide-react';
import { PageIntro } from '@/components/PageIntro';
import { Button } from '@/components/ui/button';
import { siteCopy } from '@/lib/site-copy';
import { useSite } from '@/lib/site';

const inputCls =
  'w-full rounded-xl border border-[rgba(44,37,29,.16)] bg-cream2 px-4 py-2.5 text-sm text-ink outline-none placeholder:text-muted focus:border-gold';

export function ContactPage() {
  const { lang } = useSite();
  const copy = siteCopy[lang];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSent(true);
  };

  return (
    <>
      <PageIntro
        dark
        eyebrow={copy.contact.eyebrow}
        title={copy.contact.title}
        description={copy.contact.subtitle}
      />

      <div className="mx-auto grid max-w-[1000px] items-start gap-6 px-5 pt-2 lg:grid-cols-[1fr_280px]">
        <form onSubmit={submit} className="glass p-6 sm:p-8">
          {sent && (
            <div className="mb-5 rounded-2xl bg-board p-4 text-cream">
              <p className="font-medium">{copy.contact.sent}</p>
              <p className="mt-1 text-xs text-cream/65">{copy.contact.demoNote}</p>
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm">
              <span>{copy.contact.nameLabel}</span>
              <input required value={name} onChange={(event) => setName(event.target.value)} className={inputCls} />
            </label>
            <label className="grid gap-2 text-sm">
              <span>{copy.contact.emailLabel}</span>
              <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputCls} />
            </label>
            <label className="grid gap-2 text-sm sm:col-span-2">
              <span>{copy.contact.subjectLabel}</span>
              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder={copy.contact.subjectPh}
                className={inputCls}
              />
            </label>
            <label className="grid gap-2 text-sm sm:col-span-2">
              <span>{copy.contact.messageLabel}</span>
              <textarea
                required
                rows={6}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder={copy.contact.messagePh}
                className={inputCls}
              />
            </label>
          </div>
          <Button variant="gold" type="submit" className="mt-6">
            {copy.contact.submit}
            <Send className="size-4" />
          </Button>
        </form>

        <aside className="board-panel rounded-[24px] p-6 text-cream">
          <Mail className="size-7 text-gold" />
          <h2 className="mt-4 font-serif text-[30px] leading-[1.05] font-medium">{copy.contact.title}</h2>
          <p className="mt-3 text-sm leading-[1.6] font-light text-cream/75">{copy.contact.response}</p>
          <p className="mt-5 border-t border-cream/15 pt-4 text-xs leading-[1.5] text-cream/55">
            {copy.contact.demoNote}
          </p>
        </aside>
      </div>
    </>
  );
}
