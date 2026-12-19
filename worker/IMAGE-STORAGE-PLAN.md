# Night: ছবি ও ব্যাকআপের পূর্ণ তালিকা (কাজ চলছে)

এটি সম্মত উদ্দেশ্য ও বাস্তব অবস্থার তালিকা, সম্পূর্ণ চালু ব্যবস্থা নয়। বর্তমানে সব D1 লেখা ও নতুন ছবি GitHub-এ স্বয়ংক্রিয়ভাবে ব্যাকআপ হয় না। মালিক আসল D1-এ image migration `0003_images.sql` ও live index `0004_live_notices_index.sql` প্রয়োগ করেছেন; test health উভয় schema ও migration ledger যাচাই করেছে। পরীক্ষামূলক Worker-এ নতুন ছবি D1-এ যাবে; সীমিত production launch-এর প্রস্তাবিত configuration-এও D1 upload চালু, তবে deploy ও login আলাদাভাবে যাচাই দরকার।

## ভবিষ্যতে কোন ছবির কী হবে

নিচে **D1** = চালু ওয়েবসাইটের নতুন ছবি; **backup branch** = আলাদাভাবে সংরক্ষিত কপি; **main** = মূল source-এ দীর্ঘমেয়াদি কপি, যেখান থেকে Cloudflare assets deploy হয়। D1-এর ছবির আপলোড সফল হলেই ব্যাকআপ বা main-এ কপি হয়েছে—এমন ধরে নেওয়া যাবে না। প্রস্তাবিত backup সম্পূর্ণ encrypted হবে; এখনও তৈরি বা চালু হয়নি।

| ছবির ধরন | চালু কপি | backup branch | main-এ কপি |
| --- | --- | --- | --- |
| অধ্যক্ষ, শিক্ষক ও দীর্ঘস্থায়ী কর্মকর্তা পরিচিতি | বিদ্যমান main assets; Night-এ নতুন ছবি প্রথমে D1 | D1-তে যোগ করা ছবি ব্যাকআপের পরিকল্পনা | দীর্ঘস্থায়ী ছবি যাচাই ও সম্মতির পর source release দিয়ে; বিদ্যমান ছবিগুলো ইতিমধ্যে আছে |
| কলেজের logo, favicon, app icon ও সাইটের পরিচয়চিত্র | বর্তমান main assets | main নিজেই source copy; নতুন D1 সংস্করণ থাকলে সেটিরও backup পরিকল্পিত | থাকবে; পরিবর্তন যাচাই করে release |
| কলেজ ভবন, ক্যাম্পাস ও স্থায়ী পরিচিতির ছবি | বিদ্যমান main assets; Night-এ পরিবর্তিত ছবি D1 | D1 সংস্করণের backup পরিকল্পিত | দীর্ঘস্থায়ী ও অনুমোদিত হলে থাকবে |
| সাইট টিম/ব্যক্তির দীর্ঘস্থায়ী profile photo | বিদ্যমান main assets; Night-এ নতুন সংস্করণ D1 | D1 সংস্করণের backup পরিকল্পিত | সম্মতি ও যাচাইয়ের পর রাখা যাবে |
| অনুষদ/বিভাগের স্থায়ী পরিচিতি, ইতিহাস বা প্রকাশনার ছবি | পুরোনো source ছবি main; Night-এর নতুন ছবি D1 | নতুন D1 ছবির backup পরিকল্পিত | দীর্ঘমেয়াদি ও যাচাইকৃত ছবি থাকবে; উৎস-সতর্কতা বজায় থাকবে |
| সাধারণ নোটিশ, ভর্তি, পরীক্ষা, বিজ্ঞপ্তির scan | নতুন ছবি D1 | পরিকল্পিত encrypted backup | সাধারণত নয়; গুরুত্বপূর্ণ নির্দিষ্ট ঐতিহাসিক source আলাদা যাচাইয়ের পর রাখা যাবে |
| ক্লাস বা পরীক্ষার রুটিনের পরিবর্তনশীল ছবি | নতুন ছবি D1 | পরিকল্পিত encrypted backup | সাধারণত নয়; পুরোনো উৎস হিসেবে থাকা বর্তমান ছবি সরানো হবে না |
| অনুষ্ঠান, meeting, সভা, সাময়িক প্রচার, ব্যানার | নতুন ছবি D1 | পরিকল্পিত encrypted backup | সাধারণত নয়; গুরুত্বপূর্ণ স্থায়ী ঐতিহাসিক ছবি আলাদা অনুমোদনে রাখা যাবে |
| গ্যালারি বা পৃষ্ঠায় Night দিয়ে যোগ করা অন্য ছবি | D1 | পরিকল্পিত encrypted backup | দীর্ঘমেয়াদি/অনুমোদিত হলে বেছে নেওয়া; বাকি নয় |
| Night-এর অন্য সব ছবি, যেগুলো উপরের কোনো ভাগে পড়ে না | প্রথমে D1 | পরিকল্পিত encrypted backup | আলাদা যাচাই করে নির্বাচন; নিজে থেকে স্থায়ী ধরা হবে না |
| আগের ওয়েব আর্কাইভ থেকে দেখানো gallery ছবি | আপাতত আগের external archive URL | এখনও আমাদের backup নয় | এখন নেই; অধিকার/অনুমতি ও কপি যাচাই ছাড়া সরানো বা কপি নয় |

**Night-এর D1 আপলোড main-এ নিজে কপি করে না।** দীর্ঘস্থায়ী নতুন শিক্ষক-ছবি main-এ নিতে source-এ পরিবর্তন, যাচাই ও release লাগবে; এই সেশন সরাসরি main বা অন্য branch-এ push করতে পারে না। main-এ স্থায়ী ছবি আছে মানেই সেটির ব্যক্তি, পদবি, সময়কাল বা প্রকাশের অনুমতি এখন যাচাইকৃত নয়।

## ইতিমধ্যে main-এ থাকা ছবির বাস্তব তালিকা

এই তালিকা বর্তমান `origin/main`-এর `public/assets` পরীক্ষা করে লেখা; আগের ফাইল সরানো হয়নি।

- সাইট পরিচয়: `logo.png`, `icons/app-192.png`, `icons/app-512.png`, `icons/favicon.svg`।
- অধ্যক্ষ ও শিক্ষক (`teachers/`): `principal.jpg`, `accounting-one.jpg`, `accounting-two.jpg`, `bangla.jpg`, `botany.jpg`, `economics.jpg`, `english.jpg`, `history-one.jpg`, `history-two.jpg`, `management.jpg`, `math.jpg`, `physics.jpg`, `political-one.jpg`, `political-two.jpg`।
- দীর্ঘমেয়াদি পরিচয়/উৎস (`photos/`): `campus.webp`, `college-profile.jpg`, `honours-bangla.jpg`, `honours-history.jpg`, `mahadin-2026-480.webp`, `mahadin-2026-900.webp`, `vigilance.jpg`। এগুলোর উৎস ও তারিখ সংক্রান্ত বর্তমান সতর্কতা অপরিবর্তিত।
- পুরোনো রুটিন/নোটিশের source copy (`photos/`): `class-routine.jpg`, `class-suspended-notice-2026.jpg`, `parents-meeting-notice-2026.jpg`। এগুলো archive/source হিসেবে ইতিমধ্যে main-এ; নতুন সাময়িক ছবি সেখানে স্বয়ংক্রিয়ভাবে যাবে না এবং পুরোনো তথ্য বর্তমান বলে ধরা যাবে না।

## D1, backup ও প্রকাশ্যতার সীমা

- D1-এর ছবি প্রকাশ্য URL-এ রাখা পরিকল্পনা: URL জানা থাকলে লেখা প্রকাশের আগেও ছবি দেখা যাবে। ব্যক্তিগত নথি বা অনুমতিবিহীন ছবি আপলোড করবেন না। ছবি স্বয়ংক্রিয়ভাবে মেয়াদ শেষে মুছে যাবে না।
- repository `chugc/chugc.site` **পাবলিক**: নতুন branch-ও পাবলিক। Night-এর খসড়া, ব্যক্তিগত যোগাযোগ এবং ব্যাকআপের বিষয়বস্তু সুরক্ষার জন্য plaintext content backup public branch-এ রাখা যাবে না। আলাদা, এলোমেলো encryption key দিয়ে content এবং image backup encrypt করার কাজ চলছে; key backup branch বা chat-এ যাবে না। key হারালে encrypted backup উদ্ধার করা যাবে না—একটি নিরাপদ offline copy রাখতে হবে।
- GitHub backup branch একই GitHub account-এর ওপর নির্ভরশীল। GitHub suspend হলে সেখানকার backup সাময়িক বা স্থায়ীভাবে অপ্রাপ্য হতে পারে, কিন্তু আলাদা D1 চালু থাকলে সাইটের নতুন ছবির serving GitHub-নির্ভর হবে না। Cloudflare account হারালে সম্পূর্ণ আলাদা নিরাপদ backup দরকার।
- GitHub App-এর Contents write পুরো repository-তে প্রযোজ্য, একটি branch বা folder-এ সীমাবদ্ধ নয়। ব্রাঞ্চ বা App-এর উপস্থিতি backup সফল হওয়ার প্রমাণ নয়; সাফল্য, error, পুনরায় চেষ্টা ও পরীক্ষিত restore প্রয়োজন। Backup থেকে ছবি ও document উভয়ই ফিরিয়ে আনার পরিকল্পনা; secret/session কখনো backup নয়।
- পরীক্ষামূলক D1 সীমা ৫০০ ছবি, মোট ১০০ MiB, ছবি সর্বোচ্চ ৫১২ KiB; এগুলো app-এর সীমা, Cloudflare free quota-এর নিশ্চয়তা নয়। ছবিসহ ব্যাকআপ UI, backup health/restore ও বাস্তব D1 পরীক্ষা অসম্পূর্ণ। এনক্রিপ্টেড GitHub transport ও ছবিসহ মেয়াদোত্তীর্ণ নোটিশের archive শুধু স্থানীয় mock পরীক্ষায় আছে; কোনো API বা scheduler-এ সংযুক্ত নয়।
- refresh ছাড়া update-এর জন্য active page polling এবং quota লাগে। Night চালু থাকলে দৃশ্যমান ও online পেজে প্রতি এক মিনিটে প্রকাশিত নোটিশ, সংশ্লিষ্ট শিক্ষক-তথ্য ও রুটিনের নির্বাচিত অংশ পরীক্ষা হয়; পুরো পেজ reload বা form replace হয় না। ফোকাস থাকা অংশ পরে আপডেট হয় এবং network/validation error-এ আগের অংশ রাখা হয়। সাধারণ page editor-এর অন্যান্য পরিবর্তন live-update হয় না। প্রতি দৃশ্যমান tab থেকে request ও D1 reads বাড়ে; Free-plan quota এবং traffic নজরে রাখতে হবে। আগে থেকে খোলা পেজে নতুন কোড পেতে একবার নতুন করে খুলতে হবে।

## ৭ MB ছবি ও মেয়াদভিত্তিক নোটিশ — নতুন কাজ

- ছবি নির্বাচন করার সর্বোচ্চ সীমা **৭ MiB**; JPEG, PNG ও WebP। ব্রাউজার ছবি পুনরায় encode ও প্রয়োজন হলে dimension/quality কমিয়ে সর্বোচ্চ ৫১২ KiB-এর একটি ছোট public copy upload করার চেষ্টা করে। মূল পূর্ণ আকারের ফাইল D1 বা backup-এ আপলোড হচ্ছে না। অতিবড় pixel dimension, ক্ষতিগ্রস্ত ফাইল বা device memory সীমায় ৭ MiB-এর কম হলেও কোনো ছবি তৈরি নাও হতে পারে; সে ক্ষেত্রে পরিষ্কার error দিতে হবে, মূল ফাইল গোপনে upload নয়। ব্রাউজার metadata বাদ দেয়, ছবির quality/dimension বদলাতে পারে।
- নতুন Night আপডেটে শেষ দিন ঐচ্ছিকভাবে বেছে নেওয়া যায়। বাংলাদেশ সময় শেষ দিন শেষ হলে সেটি সাধারণ প্রকাশিত তালিকায় দেখানো বন্ধ হবে; দিন খালি থাকলে নিজে থেকে শেষ হবে না। এটি **archive বা deletion নয়**। পুরোনো cached editor মেয়াদ ক্ষেত্র না পাঠালে server বর্তমান মেয়াদ বজায় রাখে। আগের notice, শিক্ষক, পৃষ্ঠা ও routine-এর মেয়াদ নিজে থেকে অনুমান করা হয় না।
- **অপরিহার্য কিন্তু এখনও অসমাপ্ত:** expiry-র পরে data ও সংশ্লিষ্ট ছবি `night-backup`-এ encrypted অবস্থায় পাঠানো, commit/bytes যাচাই ও বাস্তব পুনরুদ্ধার পরীক্ষা; একই ছবি অন্য প্রকাশিত লেখা, খসড়া বা পুরোনো revision-এ ব্যবহৃত কি না দেখা; সঠিক revision অপরিবর্তিত আছে কি না পরীক্ষা করে তবেই D1 cleanup। backup/network/key সমস্যা, পুরোনো snapshot, অসম্পূর্ণ ইতিহাস, shared image বা concurrent edit থাকলে কিছু মুছবে না। এখন কোন expiry-তেই স্বয়ংক্রিয় deletion হয় না; D1 জায়গাও এখনো ফিরে আসে না।
- `night-backup` branch মালিক তৈরি করেছেন। এই সেশনের এজেন্ট সেখানে push করেনি। App-based encrypted backup-এর mock পরীক্ষায় ছবি ও লেখা পুনরায় পড়া গেছে; এটি এখনো চালু নয় এবং বাস্তব GitHub-এ পরীক্ষা হয়নি। স্থায়ী receipt/খুঁজে পাওয়ার ব্যবস্থা, নিরাপদ key recovery, reliable retry/status, D1-এ restore, archive browsing এবং নিরাপদ D1 cleanup তৈরি বা যাচাই হয়নি। মূল সাইটে এটি চালু করা যাবে না।
