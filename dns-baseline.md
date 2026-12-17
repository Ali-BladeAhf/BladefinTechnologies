# DNS baseline — bladefintechnologies.com

Read-only lookup taken on 17 December 2026. Nothing was changed.
This file is the backup to compare against after any later DNS edit.

Resolver: system default (`dig`, recursive). TTLs are remaining cache time at lookup, not the zone TTL.

## A

```
bladefintechnologies.com.  3548  IN  A  157.173.99.71
```

Reverse DNS for `157.173.99.71`: `vmi2200277.contaboserver.net.`

## AAAA

No AAAA record.

## www

```
www.bladefintechnologies.com.  3600  IN  CNAME  bladefintechnologies.com.
```

www then follows the apex A record above. There is no separate www A record.

## MX  (mail — do not change)

```
bladefintechnologies.com.  3600  IN  MX  1   aspmx.l.google.com.
bladefintechnologies.com.  3600  IN  MX  5   alt1.aspmx.l.google.com.
bladefintechnologies.com.  3600  IN  MX  5   alt2.aspmx.l.google.com.
bladefintechnologies.com.  3600  IN  MX  10  alt3.aspmx.l.google.com.
bladefintechnologies.com.  3600  IN  MX  10  alt4.aspmx.l.google.com.
```

## NS  (nameservers — do not change)

```
bladefintechnologies.com.  3600  IN  NS  ns63.domaincontrol.com.
bladefintechnologies.com.  3600  IN  NS  ns64.domaincontrol.com.
```

These are GoDaddy nameservers.

## TXT

```
bladefintechnologies.com.  1800  IN  TXT  "v=spf1 include:dc-aa8e722993._spfm.bladefintechnologies.com ~all"
bladefintechnologies.com.  1800  IN  TXT  "google-site-verification=zepssv9nvkk7gUNia1KbqccySTXmINXw-XQhIDf8kDU"
```

SPF include target (also mail — do not change):

```
dc-aa8e722993._spfm.bladefintechnologies.com.  3600  IN  TXT  "v=spf1 include:_spf.google.com ~all"
```

## _dmarc TXT  (mail — do not change)

```
_dmarc.bladefintechnologies.com.  3600  IN  TXT  "v=DMARC1; p=reject; adkim=r; aspf=r; rua=mailto:dmarc_rua@onsecureserver.net;"
```

## google._domainkey TXT  (mail — do not change)

No TXT record was published at `google._domainkey.bladefintechnologies.com` at the time of this lookup.

The same empty result was returned for `default`, `selector1`, `selector2`, `k1`, `s1`, `s2`, and `dkim`._domainkey. One extra name, `cm._domainkey`, timed out and is not confirmed.

## api

No A record and no CNAME at `api.bladefintechnologies.com`.

## Which records are mail records

Do not edit, delete, or replace any of these:

- MX records pointing at `aspmx.l.google.com` and `alt1`–`alt4.aspmx.l.google.com`
- Apex TXT that starts with `v=spf1`
- TXT at `dc-aa8e722993._spfm.bladefintechnologies.com`
- TXT at `_dmarc.bladefintechnologies.com`
- Any future TXT at `google._domainkey` or another `_domainkey` name

The Google site-verification TXT is not mail delivery, and it must stay so Search Console keeps verifying.

The A record and the www CNAME are website records. They are the ones a later domain connection would replace, and only after you confirm that step.
