import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import dotenv from 'dotenv';

dotenv.config();

const url = process.env.DATABASE_URL!;
console.log('Connecting to:', url.replace(/:[^@]+@/, ':***@'));
const adapter = new PrismaMariaDb(url);
const prisma = new PrismaClient({ adapter });

const DIVISIONS = [
  { name: 'Dhaka', nameBn: 'ঢাকা', slug: 'dhaka' },
  { name: 'Chittagong', nameBn: 'চট্টগ্রাম', slug: 'chittagong' },
  { name: 'Rajshahi', nameBn: 'রাজশাহী', slug: 'rajshahi' },
  { name: 'Khulna', nameBn: 'খুলনা', slug: 'khulna' },
  { name: 'Barisal', nameBn: 'বরিশাল', slug: 'barisal' },
  { name: 'Sylhet', nameBn: 'সিলেট', slug: 'sylhet' },
  { name: 'Rangpur', nameBn: 'রংপুর', slug: 'rangpur' },
  { name: 'Mymensingh', nameBn: 'ময়মনসিংহ', slug: 'mymensingh' },
];

const DISTRICTS: Record<string, { name: string; nameBn: string; slug: string }[]> = {
  dhaka: [
    { name: 'Dhaka', nameBn: 'ঢাকা', slug: 'dhaka' },
    { name: 'Gazipur', nameBn: 'গাজীপুর', slug: 'gazipur' },
    { name: 'Narayanganj', nameBn: 'নারায়ণগঞ্জ', slug: 'narayanganj' },
    { name: 'Tangail', nameBn: 'টাঙ্গাইল', slug: 'tangail' },
    { name: 'Kishoreganj', nameBn: 'কিশোরগঞ্জ', slug: 'kishoreganj' },
    { name: 'Manikganj', nameBn: 'মানিকগঞ্জ', slug: 'manikganj' },
    { name: 'Munshiganj', nameBn: 'মুন্সিগঞ্জ', slug: 'munshiganj' },
    { name: 'Narsingdi', nameBn: 'নরসিংদী', slug: 'narsingdi' },
    { name: 'Faridpur', nameBn: 'ফরিদপুর', slug: 'faridpur' },
    { name: 'Gopalganj', nameBn: 'গোপালগঞ্জ', slug: 'gopalganj' },
    { name: 'Madaripur', nameBn: 'মাদারীপুর', slug: 'madaripur' },
    { name: 'Rajbari', nameBn: 'রাজবাড়ী', slug: 'rajbari' },
    { name: 'Shariatpur', nameBn: 'শরীয়তপুর', slug: 'shariatpur' },
  ],
  chittagong: [
    { name: 'Chittagong', nameBn: 'চট্টগ্রাম', slug: 'chittagong' },
    { name: 'Comilla', nameBn: 'কুমিল্লা', slug: 'comilla' },
    { name: "Cox's Bazar", nameBn: 'কক্সবাজার', slug: 'coxs-bazar' },
    { name: 'Feni', nameBn: 'ফেনী', slug: 'feni' },
    { name: 'Khagrachari', nameBn: 'খাগড়াছড়ি', slug: 'khagrachari' },
    { name: 'Lakshmipur', nameBn: 'লক্ষ্মীপুর', slug: 'lakshmipur' },
    { name: 'Noakhali', nameBn: 'নোয়াখালী', slug: 'noakhali' },
    { name: 'Rangamati', nameBn: 'রাঙামাটি', slug: 'rangamati' },
    { name: 'Bandarban', nameBn: 'বান্দরবান', slug: 'bandarban' },
    { name: 'Brahmanbaria', nameBn: 'ব্রাহ্মণবাড়িয়া', slug: 'brahmanbaria' },
    { name: 'Chandpur', nameBn: 'চাঁদপুর', slug: 'chandpur' },
  ],
  rajshahi: [
    { name: 'Rajshahi', nameBn: 'রাজশাহী', slug: 'rajshahi' },
    { name: 'Bogra', nameBn: 'বগুড়া', slug: 'bogra' },
    { name: 'Chapainawabganj', nameBn: 'চাঁপাইনবাবগঞ্জ', slug: 'chapainawabganj' },
    { name: 'Joypurhat', nameBn: 'জয়পুরহাট', slug: 'joypurhat' },
    { name: 'Naogaon', nameBn: 'নওগাঁ', slug: 'naogaon' },
    { name: 'Natore', nameBn: 'নাটোর', slug: 'natore' },
    { name: 'Nawabganj', nameBn: 'নবাবগঞ্জ', slug: 'nawabganj' },
    { name: 'Pabna', nameBn: 'পাবনা', slug: 'pabna' },
    { name: 'Sirajganj', nameBn: 'সিরাজগঞ্জ', slug: 'sirajganj' },
  ],
  khulna: [
    { name: 'Khulna', nameBn: 'খুলনা', slug: 'khulna' },
    { name: 'Bagerhat', nameBn: 'বাগেরহাট', slug: 'bagerhat' },
    { name: 'Chuadanga', nameBn: 'চুয়াডাঙ্গা', slug: 'chuadanga' },
    { name: 'Jessore', nameBn: 'যশোর', slug: 'jessore' },
    { name: 'Jhenaidah', nameBn: 'ঝিনাইদহ', slug: 'jhenaidah' },
    { name: 'Kushtia', nameBn: 'কুষ্টিয়া', slug: 'kushtia' },
    { name: 'Magura', nameBn: 'মাগুরা', slug: 'magura' },
    { name: 'Meherpur', nameBn: 'মেহেরপুর', slug: 'meherpur' },
    { name: 'Narail', nameBn: 'নড়াইল', slug: 'narail' },
    { name: 'Satkhira', nameBn: 'সাতক্ষীরা', slug: 'satkhira' },
  ],
  barisal: [
    { name: 'Barisal', nameBn: 'বরিশাল', slug: 'barisal' },
    { name: 'Barguna', nameBn: 'বরগুনা', slug: 'barguna' },
    { name: 'Bhola', nameBn: 'ভোলা', slug: 'bhola' },
    { name: 'Jhalokati', nameBn: 'ঝালকাঠি', slug: 'jhalokati' },
    { name: 'Patuakhali', nameBn: 'পটুয়াখালী', slug: 'patuakhali' },
    { name: 'Pirojpur', nameBn: 'পিরোজপুর', slug: 'pirojpur' },
  ],
  sylhet: [
    { name: 'Sylhet', nameBn: 'সিলেট', slug: 'sylhet' },
    { name: 'Habiganj', nameBn: 'হবিগঞ্জ', slug: 'habiganj' },
    { name: 'Moulvibazar', nameBn: 'মৌলভীবাজার', slug: 'moulvibazar' },
    { name: 'Sunamganj', nameBn: 'সুনামগঞ্জ', slug: 'sunamganj' },
  ],
  rangpur: [
    { name: 'Rangpur', nameBn: 'রংপুর', slug: 'rangpur' },
    { name: 'Dinajpur', nameBn: 'দিনাজপুর', slug: 'dinajpur' },
    { name: 'Gaibandha', nameBn: 'গাইবান্ধা', slug: 'gaibandha' },
    { name: 'Kurigram', nameBn: 'কুড়িগ্রাম', slug: 'kurigram' },
    { name: 'Lalmonirhat', nameBn: 'লালমনিরহাট', slug: 'lalmonirhat' },
    { name: 'Nilphamari', nameBn: 'নীলফামারী', slug: 'nilphamari' },
    { name: 'Panchagarh', nameBn: 'পঞ্চগড়', slug: 'panchagarh' },
    { name: 'Thakurgaon', nameBn: 'ঠাকুরগাঁও', slug: 'thakurgaon' },
  ],
  mymensingh: [
    { name: 'Mymensingh', nameBn: 'ময়মনসিংহ', slug: 'mymensingh' },
    { name: 'Jamalpur', nameBn: 'জামালপুর', slug: 'jamalpur' },
    { name: 'Netrokona', nameBn: 'নেত্রকোনা', slug: 'netrokona' },
    { name: 'Sherpur', nameBn: 'শেরপুর', slug: 'sherpur' },
  ],
};

// Key upazilas/thanas for major cities (most relevant for property rental)
const UPAZILAS: Record<string, { name: string; nameBn: string; slug: string }[]> = {
  dhaka: [
    { name: 'Dhanmondi', nameBn: 'ধানমন্ডি', slug: 'dhanmondi' },
    { name: 'Gulshan', nameBn: 'গুলশান', slug: 'gulshan' },
    { name: 'Banani', nameBn: 'বনানী', slug: 'banani' },
    { name: 'Uttara', nameBn: 'উত্তরা', slug: 'uttara' },
    { name: 'Mirpur', nameBn: 'মিরপুর', slug: 'mirpur' },
    { name: 'Mohammadpur', nameBn: 'মোহাম্মদপুর', slug: 'mohammadpur' },
    { name: 'Motijheel', nameBn: 'মতিঝিল', slug: 'motijheel' },
    { name: 'Tejgaon', nameBn: 'তেজগাঁও', slug: 'tejgaon' },
    { name: 'Badda', nameBn: 'বাড্ডা', slug: 'badda' },
    { name: 'Khilgaon', nameBn: 'খিলগাঁও', slug: 'khilgaon' },
    { name: 'Lalbagh', nameBn: 'লালবাগ', slug: 'lalbagh' },
    { name: 'Wari', nameBn: 'ওয়ারী', slug: 'wari' },
    { name: 'Cantonment', nameBn: 'ক্যান্টনমেন্ট', slug: 'cantonment' },
    { name: 'Ramna', nameBn: 'রমনা', slug: 'ramna' },
    { name: 'Shahbagh', nameBn: 'শাহবাগ', slug: 'shahbagh' },
    { name: 'Bashundhara', nameBn: 'বসুন্ধরা', slug: 'bashundhara' },
    { name: 'Adabor', nameBn: 'আদাবর', slug: 'adabor' },
    { name: 'Kafrul', nameBn: 'কাফরুল', slug: 'kafrul' },
  ],
  chittagong: [
    { name: 'Chattogram Sadar', nameBn: 'চট্টগ্রাম সদর', slug: 'ctg-sadar' },
    { name: 'Panchlaish', nameBn: 'পাঁচলাইশ', slug: 'panchlaish' },
    { name: 'Bayazid', nameBn: 'বায়েজীদ', slug: 'bayazid' },
    { name: 'Chandgaon', nameBn: 'চান্দগাঁও', slug: 'chandgaon' },
    { name: 'Halishahar', nameBn: 'হালিশহর', slug: 'halishahar' },
    { name: 'Khulshi', nameBn: 'খুলশী', slug: 'khulshi' },
    { name: 'Agrabad', nameBn: 'আগ্রাবাদ', slug: 'agrabad' },
    { name: 'Nasirabad', nameBn: 'নাসিরাবাদ', slug: 'nasirabad' },
  ],
  sylhet: [
    { name: 'Sylhet Sadar', nameBn: 'সিলেট সদর', slug: 'syl-sadar' },
    { name: 'South Surma', nameBn: 'দক্ষিণ সুরমা', slug: 'south-surma' },
    { name: 'Jaintiapur', nameBn: 'জৈন্তাপুর', slug: 'jaintiapur' },
    { name: 'Golapganj', nameBn: 'গোলাপগঞ্জ', slug: 'golapganj' },
    { name: 'Beanibazar', nameBn: 'বিয়ানীবাজার', slug: 'beanibazar' },
    { name: 'Zakiganj', nameBn: 'জকিগঞ্জ', slug: 'zakiganj' },
    { name: 'Kanaighat', nameBn: 'কানাইঘাট', slug: 'kanaighat' },
    { name: 'Companiganj', nameBn: 'কোম্পানীগঞ্জ', slug: 'companiganj' },
    { name: 'Bishwanath', nameBn: 'বিশ্বনাথ', slug: 'bishwanath' },
    { name: 'Balaganj', nameBn: 'বালাগঞ্জ', slug: 'balaganj' },
    { name: 'Osmani Nagar', nameBn: 'ওসমানী নগর', slug: 'osmani-nagar' },
    { name: 'Fenchuganj', nameBn: 'ফেঞ্চুগঞ্জ', slug: 'fenchuganj' },
  ],
  rajshahi: [
    { name: 'Boalia', nameBn: 'বোয়ালিয়া', slug: 'boalia' },
    { name: 'Motihar', nameBn: 'মতিহার', slug: 'motihar' },
    { name: 'Shah Makhdum', nameBn: 'শাহ মখদুম', slug: 'shah-makhdum' },
    { name: 'Rajpara', nameBn: 'রাজপাড়া', slug: 'rajpara' },
  ],
  khulna: [
    { name: 'Khulna Sadar', nameBn: 'খুলনা সদর', slug: 'khl-sadar' },
    { name: 'Sonadanga', nameBn: 'সোনাডাঙ্গা', slug: 'sonadanga' },
    { name: 'Khalishpur', nameBn: 'খালিশপুর', slug: 'khalishpur' },
    { name: 'Daulatpur', nameBn: 'দৌলতপুর', slug: 'daulatpur' },
  ],
};

// Key areas within major upazilas (Dhaka primarily)
const AREAS: Record<string, { name: string; nameBn: string; slug: string }[]> = {
  gulshan: [
    { name: 'Gulshan-1', nameBn: 'গুলশান-১', slug: 'gulshan-1' },
    { name: 'Gulshan-2', nameBn: 'গুলশান-২', slug: 'gulshan-2' },
    { name: 'Niketan', nameBn: 'নিকেতন', slug: 'niketan' },
    { name: 'Nordda', nameBn: 'নর্দ্দা', slug: 'nordda' },
  ],
  banani: [
    { name: 'Banani DOHS', nameBn: 'বনানী ডিওএইচএস', slug: 'banani-dohs' },
    { name: 'Banani Main Road', nameBn: 'বনানী মেইন রোড', slug: 'banani-main' },
    { name: 'Kamal Ataturk Avenue', nameBn: 'কামাল আতাতুর্ক', slug: 'kamal-ataturk' },
  ],
  dhanmondi: [
    { name: 'Dhanmondi 27', nameBn: 'ধানমন্ডি ২৭', slug: 'dhanmondi-27' },
    { name: 'Dhanmondi Lake', nameBn: 'ধানমন্ডি লেক', slug: 'dhanmondi-lake' },
    { name: 'Shankar', nameBn: 'শংকর', slug: 'shankar' },
    { name: 'Jigatola', nameBn: 'জিগাতলা', slug: 'jigatola' },
    { name: 'Sobhanbag', nameBn: 'সোবহানবাগ', slug: 'sobhanbag' },
  ],
  uttara: [
    { name: 'Sector 1', nameBn: 'সেক্টর ১', slug: 'uttara-sector-1' },
    { name: 'Sector 3', nameBn: 'সেক্টর ৩', slug: 'uttara-sector-3' },
    { name: 'Sector 4', nameBn: 'সেক্টর ৪', slug: 'uttara-sector-4' },
    { name: 'Sector 7', nameBn: 'সেক্টর ৭', slug: 'uttara-sector-7' },
    { name: 'Sector 10', nameBn: 'সেক্টর ১০', slug: 'uttara-sector-10' },
    { name: 'Sector 13', nameBn: 'সেক্টর ১৩', slug: 'uttara-sector-13' },
  ],
  mirpur: [
    { name: 'Mirpur-1', nameBn: 'মিরপুর-১', slug: 'mirpur-1' },
    { name: 'Mirpur-2', nameBn: 'মিরপুর-২', slug: 'mirpur-2' },
    { name: 'Mirpur-10', nameBn: 'মিরপুর-১০', slug: 'mirpur-10' },
    { name: 'Mirpur-11', nameBn: 'মিরপুর-১১', slug: 'mirpur-11' },
    { name: 'Mirpur-12', nameBn: 'মিরপুর-১২', slug: 'mirpur-12' },
    { name: 'Pallabi', nameBn: 'পল্লবী', slug: 'pallabi' },
    { name: 'Kazipara', nameBn: 'কাজীপাড়া', slug: 'kazipara' },
    { name: 'Shewrapara', nameBn: 'শেওড়াপাড়া', slug: 'shewrapara' },
  ],
  mohammadpur: [
    { name: 'Mohammadpur Town Hall', nameBn: 'মোহাম্মদপুর টাউন হল', slug: 'mohammadpur-town-hall' },
    { name: 'Nurjahan Road', nameBn: 'নূরজাহান রোড', slug: 'nurjahan-road' },
    { name: 'Tajmahal Road', nameBn: 'তাজমহল রোড', slug: 'tajmahal-road' },
    { name: 'Bosila', nameBn: 'বসিলা', slug: 'bosila' },
  ],
  bashundhara: [
    { name: 'Block A', nameBn: 'ব্লক এ', slug: 'bashundhara-a' },
    { name: 'Block B', nameBn: 'ব্লক বি', slug: 'bashundhara-b' },
    { name: 'Block C', nameBn: 'ব্লক সি', slug: 'bashundhara-c' },
    { name: 'Block D', nameBn: 'ব্লক ডি', slug: 'bashundhara-d' },
    { name: 'Block F', nameBn: 'ব্লক এফ', slug: 'bashundhara-f' },
  ],
};

async function main() {
  console.log('Seeding Bangladesh location data...');

  for (const div of DIVISIONS) {
    const division = await prisma.division.upsert({
      where: { slug: div.slug },
      update: {},
      create: div,
    });
    console.log(`  Division: ${division.name}`);

    const districts = DISTRICTS[div.slug] || [];
    for (const dist of districts) {
      const district = await prisma.district.upsert({
        where: { slug: dist.slug },
        update: {},
        create: { ...dist, divisionId: division.id },
      });

      const upazilas = UPAZILAS[dist.slug] || [];
      for (const upz of upazilas) {
        const upazila = await prisma.upazila.upsert({
          where: { slug: upz.slug },
          update: {},
          create: { ...upz, districtId: district.id },
        });

        const areas = AREAS[upz.slug] || [];
        for (const ar of areas) {
          await prisma.area.upsert({
            where: { slug: ar.slug },
            update: {},
            create: { ...ar, upazilaId: upazila.id },
          });
        }
      }
    }
  }

  console.log('Seeding complete!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
