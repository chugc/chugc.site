# Night পরীক্ষা — আসল D1, আলাদা test Worker

**শুধু পরীক্ষার জন্য।** এটি মূল সাইটের `main` Worker নয়। `wrangler.test.jsonc` আলাদা Worker `chugc-night-test` বানায়, কিন্তু ইচ্ছাকৃতভাবে একই `chugc-site` D1 ব্যবহার করে। নিচের remote migration ও পরীক্ষার লেখা **আসল ডেটাবেস পরিবর্তন করে**। মালিক ডেটাবেসটি খালি বলেছেন ও পরীক্ষার অনুমতি দিয়েছেন। ডেটাবেসে প্রয়োজনীয় তথ্য দেখা গেলে থামুন। Worker নামটি আপনার অ্যাকাউন্টে আগে থেকেই থাকলে সেটি overwrite করবেন না।

প্রয়োজন: নিজের কম্পিউটারে Node.js, Git, Cloudflare অ্যাকাউন্টে প্রবেশাধিকার, এই পরীক্ষামূলক branch-এর সর্বশেষ কোড। এই নির্দেশনা রিমোট পরীক্ষা চালায়; agent-এর sandbox-এ Cloudflare login নেই। কোনো password, hash, token, private key বা recovery তথ্য চ্যাটে দেবেন না। GitHub image upload এই ধাপে পরীক্ষিত নয়।

## ১. নিজের কম্পিউটারে কনফিগারেশন দেখুন

পরীক্ষামূলক branch থেকে `node scripts/build.cjs --check` চালান। `wrangler.test.jsonc`-এ নাম `chugc-night-test`, binding `CONTENT_DB` এবং `chugc-site`-এর ID আছে। `wrangler.jsonc` দিয়ে এই পরীক্ষায় deploy করবেন না; সেটি মূল `main` Worker-এর configuration।

নিজের Cloudflare অ্যাকাউন্টে browser-এর মাধ্যমে অনুমোদন দিন:

```sh
npx --yes wrangler@4.172.1 login
npx --yes wrangler@4.172.1 whoami
```

যাচাই করুন সঠিক অ্যাকাউন্ট এবং Worker নামটি আগে থেকে ব্যবহৃত নয়। লগইন বা কোনো গোপন তথ্য কাউকে পাঠাবেন না। যদি একটি অ্যাকাউন্টের বেশি থাকে, সঠিক অ্যাকাউন্ট নির্বাচন নিশ্চিত না হওয়া পর্যন্ত আর এগোবেন না।

## ২. খালি D1 যাচাই ও schema তৈরি

নিচের প্রথম কমান্ড কেবল টেবিলের নাম পড়ে। Cloudflare-এর সংরক্ষিত `_cf_KV` টেবিল থাকাটা স্বাভাবিক; সেটি বদলাবেন না। যদি অন্য কোনো প্রয়োজনীয় তথ্য বা আগে থেকে Night-এর টেবিল থাকে, থামুন। তারপর দ্বিতীয় কমান্ড একই আসল D1-এ Night-এর টেবিল তৈরি করে:

```sh
npx --yes wrangler@4.172.1 d1 execute CONTENT_DB --remote --config wrangler.test.jsonc --command "SELECT name FROM sqlite_master WHERE type = 'table'"
npx --yes wrangler@4.172.1 d1 migrations apply CONTENT_DB --remote --config wrangler.test.jsonc
```

`--remote` মানে আসল D1; `--local` দিলে পরীক্ষা আপনার ডিভাইসেই সীমিত থাকে। কোনো ব্যর্থতা হলে পরবর্তী ধাপ শুরু করবেন না। বিকল্প হিসেবে খালি database-এ Dashboard → Console থেকে `worker/dashboard-initial-setup.sql`-এর সম্পূর্ণ SQL **একবার** চালানো যায়। এটি একই দুই migration-এর schema এবং Wrangler-এর `d1_migrations` রেকর্ড তৈরি করে; local workerd/D1-এ তা যাচাই করা হয়েছে। কোনো error হলে আবার চালাবেন না—প্রথমে কোন statements সম্পন্ন হয়েছে যাচাই করুন। দুটি পদ্ধতি একসঙ্গে ব্যবহার করার আগে migration ledger যাচাই করুন।

## ৩. আলাদা Worker ও নিজের গোপন password

```sh
npx --yes wrangler@4.172.1 deploy --config wrangler.test.jsonc
node scripts/create-admin-password.cjs
```

দ্বিতীয় কমান্ড নিজের ডিভাইসেই একটি দৈব password এবং তার hash দেখায়। বিকল্প হিসেবে শুধু test Worker-এর `/night/setup/` পেজ ব্যবহার করা যায়: সেটি HTTPS-এ আপনার ডিভাইসের Web Crypto দিয়ে দৈব password ও hash তৈরি করে, সার্ভারে পাঠায় না। password নিরাপদ password manager-এ রাখুন। **মানুষের বানানো password-এর hash ব্যবহার করবেন না**: এই পরীক্ষামূলক সংস্করণ শুধুমাত্র দীর্ঘ দৈব password-এর জন্য তৈরি।

Cloudflare Dashboard → Workers & Pages → `chugc-night-test` → Settings → Variables and Secrets → Add: type **Secret**, name `ADMIN_PASSWORD_HASH`, value হিসেবে script-এর দেওয়া **hash** দিন। Deploy করুন। Password বা hash GitHub, chat, screenshot বা public log-এ দেবেন না। Worker `workers.dev`-এ ইন্টারনেট থেকে দেখা যায়; প্যানেল এখনও পরীক্ষামূলক, শুধু পরীক্ষার সময় চালু রাখুন। Secret যোগের আগ পর্যন্ত Night API fail-closed থাকবে।

## ৪. সীমিত পরীক্ষা

Wrangler-এর দেখানো **test Worker** URL-এর `/night/` খুলে নিজের তৈরি password ব্যবহার করুন। `main` বা সাইটের domain-এ পরীক্ষামূলক flag চালু করবেন না। আলাদা Worker হওয়া সত্ত্বেও D1 একই: যেকোনো publish/unpublish সেখানে বাস্তবে লেখা হবে।

নতুন তথ্য বা ব্যক্তিগত ছবি নয়, কেবল চেনা পরীক্ষামূলক লেখা দিন। এই সংস্করণে সাইটের চারটি তালিকাভুক্ত নোটিশ, বিদ্যমান শিক্ষক-কার্ড ও রুটিনের বিষয় সম্পাদনা করা যায়। নতুন শিক্ষক প্রকাশ আসল D1-এ দেখা গেছে; মালিক শিক্ষক ও আপডেট মুছে ফেলার কথা জানিয়েছেন, তবে স্থায়ী database deletion স্বাধীনভাবে যাচাই করা যায়নি। অনেক পৃষ্ঠার ব্যাকআপ স্থানীয়ভাবে পরীক্ষা করা হয়েছে, আসল D1-এ রিস্টোর পরীক্ষা করা হয়নি; সার্চ ও অফলাইন কপি স্থির থাকে। রুটিনের সাত পিরিয়ডের সময় সম্পাদনা স্থানীয়ভাবে যোগ হয়েছে, আসল D1-এ এখনও পরীক্ষা করা হয়নি; দিন, পিরিয়ডের সংখ্যা ও বিরতির কাঠামো বদলানো যায় না। পৃষ্ঠা বেছে নির্বাচিত লেখা, লিংক, ছবি বদলানো ও নতুন তথ্য যোগ করার সুবিধা স্থানীয়ভাবে পরীক্ষা করা হয়েছে, আসল D1-এ নয়। সব উপাদান, আর্কাইভ, মেনু ও সার্চ এখনো সম্পাদনাযোগ্য নয়; একটি পৃষ্ঠার পরিবর্তন অন্য পৃষ্ঠায় নিজে থেকে ছড়ায় না। আলাদা test Worker দিয়ে একটি বাস্তব GitHub ছবি upload সফল হয়েছে; পরীক্ষার ফাইল বর্তমান branch থেকে সরানো হলেও পুরোনো commit-এ রয়ে গেছে। কাজ, লগইন, প্রকাশ ও backup পরীক্ষা হলে **পরীক্ষার রেকর্ড শনাক্ত করে** পরিষ্কার করুন; পুরো database, migration table, অন্য রেকর্ড বা অন্যের তথ্য মুছবেন না।

প্রস্তাবিত সীমিত পরীক্ষার ID: `site/notice/routine-verification`, `teacher/science-1`, `routine/weekly`। কেবল এই রেকর্ডগুলো পরীক্ষার আগেও অনুপস্থিত ছিল এবং কেবল পরীক্ষায় তৈরি হয়েছে বলে নিশ্চিত হলে নিচের কমান্ড চালানো যাবে; না হলে চালাবেন না:

```sh
npx --yes wrangler@4.172.1 d1 execute CONTENT_DB --remote --config wrangler.test.jsonc --command "DELETE FROM content_documents WHERE id IN ('site/notice/routine-verification', 'teacher/science-1', 'routine/weekly')"
```

বিদ্যমান revision বিদেশি কী অনুযায়ী মুছে যেতে পারে। উপরের তিনটির বাইরে নতুন update তৈরি করলে তার ID জেনে আলাদাভাবে সরাতে হবে। GitHub-এ আপলোড করা ছবি এই database cleanup-এ মুছে না। পরীক্ষা শেষে Cloudflare Dashboard থেকে **শুধু `chugc-night-test` Worker** সরান বা বন্ধ করুন; `main` Worker এবং `chugc-site` D1 মুছবেন না। নিরাপত্তা ও কার্যকারিতা পর্যালোচনা এবং বাস্তব D1-এ বাকি কাজের পরীক্ষা ছাড়া Night production-এ চালু করবেন না। পরীক্ষামূলক পৃষ্ঠার নির্দিষ্ট রেকর্ড থাকলে সেটির ID নিশ্চিত না হয়ে অন্য কোনো তথ্য মুছবেন না।
