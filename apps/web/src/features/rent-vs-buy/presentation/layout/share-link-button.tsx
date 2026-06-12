'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Link2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';

export function ShareLinkButton() {
  const t = useTranslations('compare.share');
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore — older browsers; user can copy URL manually
    }
  }

  return (
    <Button size="sm" variant="outline" onClick={handleCopy} className="gap-2">
      {copied ? <Check className="h-3.5 w-3.5 text-[color:var(--color-profit)]" /> : <Link2 className="h-3.5 w-3.5" />}
      {copied ? t('copied') : t('share')}
    </Button>
  );
}
