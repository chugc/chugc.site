# Night: ছবির জন্য GitHub সেটআপ (এখনো চালু নয়)

এই ব্যবস্থা পরীক্ষামূলক। Night প্যানেল, D1, নিরাপত্তা পর্যালোচনা ও লাইভ সেটআপ এখনো সম্পূর্ণ নয়; আগে প্রোডাকশনে ব্যবহার করবেন না। GitHub App কোনো ফোন বা কম্পিউটারে ইনস্টল করার অ্যাপ নয়—এটি Night প্যানেলকে নির্দিষ্ট GitHub রিপোজিটরিতে ছবি রাখার অনুমতি দেওয়ার ব্যবস্থা। GitHub-এর ওয়েব পেজে অ্যাকাউন্ট মালিককে এটি অনুমোদন করতে হবে। এখনই কিছু সেটআপ করা বাধ্যতামূলক নয়। এখানে কোনো পাসওয়ার্ড, private key বা token পাঠাবেন না।

## কীভাবে কাজ করবে

Night-এ লগইন করা কেউ ছবি আপলোড করলে Worker সাময়িক GitHub App installation token নিয়ে নির্দিষ্ট রিপোজিটরিতে ফাইল তৈরি করবে। ব্রাউজার ছবিটি আবার তৈরি করে metadata বাদ দেবে; সংরক্ষিত ছবির আকার সর্বোচ্চ ৫১২ KiB। প্রকাশিত ছবির URL নির্দিষ্ট commit-এ স্থির থাকে। GitHub-এ রাখা ছবিগুলো পাবলিক হবে; ব্যক্তিগত বা সংবেদনশীল ছবি আপলোড করবেন না। এগুলো R2-তে যায় না।

**গুরুত্বপূর্ণ:** GitHub App-এর Contents: Read and write অনুমতি কোনো নির্দিষ্ট ফোল্ডারে সীমাবদ্ধ করা যায় না। App-এর private key ফাঁস হলে অনুমতিপ্রাপ্ত রিপোজিটরির অন্যান্য ফাইলও ঝুঁকিতে পড়তে পারে। তাই নিরাপত্তার জন্য শুধু ছবির জন্য আলাদা পাবলিক রিপোজিটরি এবং সেখানে সীমিত installation সুপারিশ করা হচ্ছে; প্রধান সাইটের কোডের রিপোজিটরিতে অনুমতি দেওয়া বেশি ঝুঁকিপূর্ণ। GitHub-এর স্টোরেজ/API সীমা এবং branch protection প্রযোজ্য। যেই branch বেছে নেওয়া হবে সেটি থাকতে হবে এবং App-এর সেখানে লেখার অনুমতি থাকতে হবে। সেই branch ও তার commit সংরক্ষিত রাখতে হবে, নইলে ভবিষ্যতে commit-pinned ছবির লিংক হারিয়ে যেতে পারে।

## GitHub App তৈরি — নিজের ব্রাউজারে

1. GitHub-এ আপনার অ্যাকাউন্টের **Settings → Developer settings → GitHub Apps → New GitHub App** খুলুন। Organization-এর মালিকানায় তৈরি করলে সেই organization-এর Developer settings ব্যবহার করুন। Homepage URL হিসেবে সাইটের ঠিকানা দিন। নাম আলাদা ও সহজে চেনা যায় এমন দিন।
2. Webhook বন্ধ রাখুন; কোনো webhook বা callback দরকার নেই। **Repository permissions → Contents: Read and write** দিন; Metadata-র বাধ্যতামূলক read-only অনুমতি থাকতে পারে। অন্য অনুমতি দেবেন না। App শুধু নিজের অ্যাকাউন্টে ইনস্টলযোগ্য রাখুন।
3. App তৈরি হলে **Install App** থেকে শুধু ছবি রাখার জন্য নির্বাচিত পাবলিক রিপোজিটরিতে ইনস্টল করুন, সব রিপোজিটরিতে নয়। App settings-এ পাওয়া **App ID** এবং installation settings-এর URL-এ থাকা **installation ID** পরে কনফিগার করতে হবে।
4. App-এর **private key** তৈরি করে নিজের ডিভাইসে নিরাপদে রাখুন। এটি GitHub থেকে নামানো RSA PEM বা PKCS#8 PEM হতে পারে; Worker দুটো ফরম্যাটই বুঝতে পারে। ফাইলটি repository, issue, chat বা GitHub Actions log-এ দেবেন না।

## ভবিষ্যৎ Cloudflare সেটিং

প্রোডাকশন চালুর আগে Worker-এর পরিবেশে `GITHUB_IMAGE_OWNER`, `GITHUB_IMAGE_REPO`, `GITHUB_IMAGE_BRANCH`, `GITHUB_APP_ID`, `GITHUB_INSTALLATION_ID` এবং **secret** `GITHUB_APP_PRIVATE_KEY` কনফিগার করতে হবে। মানগুলো নিজের Cloudflare dashboard বা নিজের কম্পিউটার থেকে Wrangler-এ দিন; চ্যাটে পাঠাবেন না। সংরক্ষিত private key কেউ যেন দেখতে বা ব্যবহার করতে না পারে তা নিশ্চিত করুন। কেবল GitHub সেটিং দিলেই Night চালু হবে না: D1 binding, migration, নিরাপদ password এবং বাকি পরীক্ষাও লাগবে।

এই ধাপে কোনো GitHub App, রিপোজিটরি, token বা Cloudflare secret তৈরি করা হয়নি। পরীক্ষা কেবল mock GitHub API দিয়ে হয়েছে; বাস্তবে আপলোড সফল হয়েছে এমন দাবি নয়।
