<script setup lang="ts">
useSeoMeta({
  title: 'Privacy policy | Fox & Ribbon',
  description: 'What Fox & Ribbon collects (almost nothing), what stays in your browser, and what happens when you click through to a shop.'
})
const updated = 'December 8, 2026'
</script>

<template>
  <div class="container-site pb-16 pt-8">
    <Breadcrumbs :items="[{ label: 'Home', to: '/' }, { label: 'Privacy policy' }]" />
    <article class="mt-4 max-w-[68ch] text-[17px] leading-relaxed text-ink/85">
      <h1 class="text-[40px] leading-none text-ink sm:text-[56px]">Privacy policy</h1>
      <p class="mt-4 text-[15px] text-muted">Last updated {{ updated }}</p>

      <p class="mt-8">
        Fox &amp; Ribbon (foxandribbon.com) is a catalogue of gift ideas. You can use all of it without an account,
        and we don’t ask for your name, email or payment details.
      </p>

      <h2 class="mt-10 text-[26px] leading-tight text-ink">What stays in your browser</h2>
      <p class="mt-3">
        Your shortlist and the gifts you recently looked at are saved in your own browser (local storage) so they are
        there when you come back. They are never sent to us. Clearing your browser data removes them.
      </p>

      <h2 class="mt-10 text-[26px] leading-tight text-ink">What our server records</h2>
      <p class="mt-3">
        Like almost every website, our server keeps short technical logs of requests (such as the page asked for, the
        time, the browser type and the IP address) to keep the site running and secure. We don’t use these to build
        profiles, and we don’t sell or share them.
      </p>
      <p class="mt-3">
        We don’t run advertising trackers or analytics cookies. Links from our Pinterest pins carry a label in the
        address (for example <span class="whitespace-nowrap">utm_source=pinterest</span>) so we can tell which pins
        bring visitors; it says nothing about who you are.
      </p>

      <h2 class="mt-10 text-[26px] leading-tight text-ink">Shops and affiliate links</h2>
      <p class="mt-3">
        When you click a gift, you go to the shop that sells it, such as Amazon. Some of these links are affiliate links:
        if you buy, we may earn a small commission at no extra cost to you. As an Amazon Associate, Fox &amp; Ribbon earns
        from qualifying purchases. Once you are on a shop’s site, its own privacy policy and cookies apply.
      </p>
      <p class="mt-3">
        Product pictures are loaded from the shops’ and our content provider’s image servers, which see the same basic
        request details as any website you visit.
      </p>

      <h2 class="mt-10 text-[26px] leading-tight text-ink">Pinterest</h2>
      <p class="mt-3">
        We publish our gift guides to our own Pinterest account. We only post our own content there; we don’t read or
        collect anything about Pinterest users.
      </p>

      <h2 class="mt-10 text-[26px] leading-tight text-ink">Children</h2>
      <p class="mt-3">Our guides include gifts for kids, but the site is meant for adults buying them, and we don’t knowingly collect anything from children.</p>

      <h2 class="mt-10 text-[26px] leading-tight text-ink">Changes and contact</h2>
      <p class="mt-3">
        If this policy changes, we’ll update the date at the top. Questions:
        <a href="mailto:hello@foxandribbon.com" class="text-link font-bold text-ink">hello@foxandribbon.com</a>.
      </p>
    </article>
  </div>
</template>
