# Night: ছবি কোথায় থাকবে (কাজ চলছে)

এটি পরিকল্পনা, সম্পূর্ণ বা চালু করা ব্যবস্থা নয়। `0003_images.sql` আগে আসল D1-এ চালানো হয়নি। বিদ্যমান টেস্ট সাইটের GitHub upload এখনো বদলায়নি। `night-images.mjs`-এ কেবল স্থানীয়ভাবে পরীক্ষিত ভিত্তি আছে; API-তে পরীক্ষামূলক flag-এর পেছনে সংযোগ যোগ করা হয়েছে, কিন্তু flag বন্ধ। Night UI, ছবিসহ backup/restore এবং auto-update বাকি।

## ছবির তালিকা ও নীতি

| ছবির ধরন | কোথায় | মন্তব্য |
| --- | --- | --- |
| বিদ্যমান অধ্যক্ষ ও শিক্ষকদের ছবি | মূল সাইটের `public/assets/teachers/` | ছবিগুলো সাইটের source ও Cloudflare deployed assets-এ থাকে। আগে যেমন আছে তেমনই থাকবে। অবস্থান কোনো ব্যক্তির বর্তমান পরিচয় বা সম্মতির প্রমাণ নয়। |
| কলেজের logo, icon, ক্যাম্পাস ও সাইটের পরিচিতির দীর্ঘস্থায়ী ছবি | মূল সাইটের assets | এগুলো code release-এর সঙ্গে পরিবর্তিত হয়; যাচাই ছাড়া বিদ্যমান ছবি সরাবেন না। |
| সাধারণ নোটিশ, অনুষ্ঠান, রুটিন, সময়সীমাভিত্তিক তথ্যের নতুন ছবি | Night-এর মাধ্যমে D1 (পরিকল্পিত) | ছবি ও তথ্য পেতে GitHub লাগবে না; upload করা মানেই স্বয়ংক্রিয়ভাবে মোছা বা মেয়াদ শেষ হওয়া নয়। |
| Night-এ নতুন বা পরিবর্তিত শিক্ষকের ছবি | প্রথমে D1 (পরিকল্পিত) | নাম, ছবি ও যোগাযোগ প্রকাশে অনুমতি যাচাই করতে হবে। দীর্ঘদিনের জন্য মূল assets-এ নিতে আলাদা যাচাই ও code release দরকার; Night তা এখন করে না। |
| আগে প্রকাশিত GitHub image URL | আপাতত আগের অবস্থায় | স্বয়ংক্রিয় স্থানান্তর নেই; যদি এ ধরনের প্রয়োজনীয় ছবি থেকে থাকে, উৎস চিহ্নিত করে পরে backup ও পরীক্ষাসহ স্থানান্তর করতে হবে। |

ছবি সর্বজনীন: অনুমান করা কঠিন URL হলেও আপলোডের পর লিংক জানা থাকলে যে কেউ দেখতে পারবেন, এমনকি লেখা প্রকাশের আগেও। ব্যক্তিগত ছবি বা নথি দেবেন না। D1 ও Cloudflare একই অ্যাকাউন্টের ওপর নির্ভরশীল; GitHub বন্ধ হলেও D1 চালু থাকলে কাজ করবে, কিন্তু Cloudflare অ্যাকাউন্ট হারালে আলাদা backup দরকার। ছবিসহ backup/restore প্রস্তুত না হওয়া পর্যন্ত নতুন পদ্ধতি production-এ চালু করা যাবে না।

## সীমা ও পরবর্তী কাজ

- ভিত্তিতে পরীক্ষামূলক সীমা ৫০০ ছবি, মোট ১০০ MiB, প্রতিটি সর্বোচ্চ ৫১২ KiB। এগুলো app-এর নিরাপত্তা সীমা, Cloudflare-এর প্রকৃত free quota-এর নিশ্চয়তা নয়; বর্তমান provider limit ও খরচ ব্যবহারের আগে যাচাই করতে হবে। বাদ দেওয়া বা পুরোনো সংস্করণে থাকা ছবি এখনো স্বয়ংক্রিয়ভাবে পরিষ্কার হয় না।
- একই origin-এর public image GET, authenticated same-origin upload ও অনুমোদিত image URL validation পরীক্ষামূলক flag-এর পেছনে সংযুক্ত; browser UI ও পূর্ণ পরীক্ষা করতে হবে; বিদ্যমান GitHub লিংক ভাঙা যাবে না। পূর্ণ decode নয়, server কেবল format structure ও dimension যাচাই করে; browser পুনরায় encode করার ব্যবস্থা আছে।
- ছবি ও metadata-এর bounded export/import, hash verification এবং content-এর backup-এর সঙ্গে দুর্যোগ পুনরুদ্ধার বাস্তবে পরীক্ষা করতে হবে; শুধু content JSON backup-এ ছবির bytes নেই। খালি ডেটাবেস ছাড়া destructive restore নয়।
- refresh ছাড়া update-এর ক্ষেত্রে page খোলা থাকলে নিয়মিত backend request লাগে এবং ফ্রি D1 quota খরচ হয়। offline/static fallback, user input, interactive widgets, active focus, accessibility ও একই পৃষ্ঠায় যোগ/মুছা পরীক্ষা ছাড়া DOM replace বা automatic page reload করবেন না। hidden tab-এ polling বন্ধ এবং ভুল/অপ্রাপ্য network-এ backoff বিবেচনা করুন।
- D1 migration স্থানীয় workerd-এ পরীক্ষা করা হয়েছে। `chugc-site` test ও production দুটির shared বাস্তব database; migration প্রয়োগ ও production rollout আগে নিরাপত্তা পরীক্ষা ও backup পরিকল্পনা সম্পূর্ণ করা প্রয়োজন।
