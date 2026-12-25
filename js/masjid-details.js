// Extra facts about each masjid. Everything here was read on the page named in "sources".
// Leave a field out when it isn't known: the app then says so instead of guessing.
//
// The key is the masjid's name in lower case with dashes, the same as in its link (#darul-iman).
//   since     year, with a word in front when it needs one
//   about     one or two sentences
//   also      other names, so that search finds them
//   jumuah    [label, time] for each Friday prayer
//   services  keys from serviceNames below
//   sources   [name, address]; no address for something the author knows first-hand
var detailsChecked = 'December 25, 2026';

var serviceNames = {
    school: 'Children\u2019s classes',
    adults: 'Adult classes',
    women: 'Women\u2019s prayer space',
    funeral: 'Funeral services',
    nikah: 'Nikah (marriage)',
    help: 'Help for people in need',
    counseling: 'Counseling',
    newmuslim: 'Welcome for new Muslims',
    youth: 'Youth programs',
    library: 'Library',
    wheelchair: 'Wheelchair access',
    parking: 'Parking'
};

var masjidDetails = {
    'islamic-society-of-milwaukee': {
        since: 'Main Center since 1982',
        about: 'The Main Center opened in a former school building. The society also runs centers in Brookfield and near UW\u2013Milwaukee, and Salam School.',
        services: ['school', 'adults', 'women', 'funeral', 'counseling'],
        sources: [['Islamic Society of Milwaukee', 'https://www.ismonline.org/ism-main-center'], ['confirmed by the author']]
    },
    'islamic-society-of-milwaukee-university-center': {
        since: 'Since 2015',
        about: 'Across the street from the UW\u2013Milwaukee Student Union, for students, staff and neighbors.',
        jumuah: [['Until March 14, 2027', '1:00 PM']],
        sources: [['ISM University', 'https://www.ismonline.org/ism-university']]
    },
    'masjid-al-noor-ism-west': {
        since: 'Since 2015',
        about: 'The Brookfield center of the Islamic Society of Milwaukee. It serves Muslims in Waukesha and the surrounding counties.',
        services: ['women', 'youth', 'adults'],
        sources: [['ISM Brookfield', 'https://www.ismonline.org/ism-brookfield'],
            ['Wisconsin Muslim Journal', 'https://wisconsinmuslimjournal.org/islamic-society-of-milwaukee-brookfield-celebrates-10-years/']]
    },
    'masjid-al-qur-an': {
        since: 'Opened in 1997',
        about: 'Run by the Al Qur\u2019an Foundation, which began in 1992. It hosts a chapter of the Madina Institute and an academy for children.',
        jumuah: [['Khutbah', '1:10 PM'], ['Prayer', '1:35 PM']],
        services: ['school', 'adults', 'women'],
        sources: [['Masjid Al Qur\u2019an', 'https://www.alquranmke.org/']]
    },
    'masjid-al-huda-greenfield': {
        about: 'The main campus of Al-Huda, with three Friday prayers, a Quran school, tutoring and its own funeral home.',
        jumuah: [['First khutbah', '12:00 PM'], ['Second khutbah', '12:45 PM'], ['Third khutbah', '1:30 PM']],
        services: ['school', 'adults', 'funeral', 'nikah', 'help'],
        sources: [['Al-Huda', 'https://alhudamke.org/']]
    },
    'masjid-al-huda-south-milwaukee': {
        about: 'The South Milwaukee campus of Al-Huda, whose main campus is in Greenfield.',
        jumuah: [['Khutbah', '1:10 PM'], ['Iqamah', '1:30 PM']],
        sources: [['Al-Huda', 'https://alhudamke.org/']]
    },
    'baitul-qadir-mosque': {
        about: 'The mosque of the Ahmadiyya Muslim Community in Milwaukee. It holds the five daily prayers and Quran classes, and welcomes guests of every faith.',
        jumuah: [['Khutbah and prayer', '1:00 PM']],
        services: ['adults'],
        sources: [['Ahmadiyya Muslim Community USA', 'https://www.ahmadiyya.us/mosques/bait-ul-qadir-milwaukee-milwaukee/']]
    },
    'islamic-resource-center': {
        about: 'A library and community center run by the Milwaukee Muslim Women\u2019s Coalition, with book clubs, health programs and speakers. Open Monday to Friday, 10 AM to 6 PM.',
        services: ['library', 'youth', 'wheelchair'],
        sources: [['Milwaukee Muslim Women\u2019s Coalition', 'https://mmwconline.org/'],
            ['Historic Milwaukee', 'https://historicmilwaukee.org/doors-open/buildings/islamic-resource-center-milwaukee-muslim-womens-coalition/']]
    },
    'milwaukee-islamic-dawah-center': {
        about: 'Home of a food pantry that the Islamic Society of Milwaukee helps to fund.',
        services: ['help'],
        sources: [['Islamic Society of Milwaukee', 'https://www.ismonline.org/food-pantry']]
    },
    'masjid-rohingnya-milwaukee': {
        since: 'Since 2014',
        about: 'Also listed as the Masjid Rohingya Community Center. Parking is limited.',
        sources: [['Prayers Connect', 'https://prayersconnect.com/mosques/84062793-masjid-rohingnya-milwaukee-milwaukee-wisconsin-united-states']]
    },
    'darul-iman': {
        since: 'Since 2015',
        about: 'Follows the Hanafi school. The prayer room is open day and night, and there is a community dinner every Friday evening. Its Abrar Academy teaches Quran reading and memorization.',
        jumuah: [['Starts', '1:10 PM'], ['Arabic khutbah', '1:30 PM']],
        services: ['school', 'adults'],
        sources: [['Darul Iman', 'http://darul-iman.org/salah-juma-timing/']]
    },
    'madinah-community-center': {
        also: 'Masjid Us-Sunnah, Masjid Al-Sunnah',
        about: 'Also known as Masjid Us-Sunnah.',
        services: ['women'],
        sources: [['confirmed by the author']]
    },
    'islamic-center-of-madison': {
        services: ['women'],
        sources: [['confirmed by the author']]
    },
    'islamic-center-of-east-madison': {
        about: 'Holds Friday and Ramadan prayers, a weekend Quran school and classes for all ages. The Madison Muslim Funeral Home has the same address.',
        services: ['school', 'adults', 'women', 'funeral', 'nikah', 'counseling', 'newmuslim'],
        sources: [['Islamic Center of East Madison', 'https://islamiccenterofeastmadison.com/our-services/'],
            ['Madison Muslims', 'https://madisonmuslims.org/services/funeral'], ['confirmed by the author']]
    },
    'whitewater-islamic-center': {
        about: 'Offers free Quran classes for children and adults, and is open to anyone curious about Islam.',
        jumuah: [['Starts', '1:10 PM']],
        services: ['school', 'adults'],
        sources: [['Whitewater Islamic Center', 'https://www.whitewaterislamicenter.com/']]
    },
    'muslim-center-of-beloit': {
        about: 'The prayer hall is listed as wheelchair accessible, but the wudu area may not be. A women\u2019s space may not be available, so call ahead.',
        services: ['wheelchair', 'parking'],
        sources: [['Prayers Connect', 'https://prayersconnect.com/mosques/84062596-muslim-center-of-beloit-beloit-wisconsin-united-states']]
    },
    'fox-valley-islamic-center': {
        since: 'Community since 1970',
        about: 'The Fox Valley Islamic Society grew from about ten families. It built its first masjid in Neenah in 1980 and later broke ground on a larger one.',
        jumuah: [['Prayer', '1:05 PM']],
        services: ['school', 'adults', 'women', 'funeral', 'nikah', 'newmuslim'],
        sources: [['Fox Valley Islamic Society', 'https://fvis.org/'],
            ['Wisconsin Muslim Journal', 'https://wisconsinmuslimjournal.org/how-neenah-wisconsin-got-its-first-mosque/']]
    },
    'islamic-society-of-sheboygan': {
        jumuah: [['Khutbah', '1:10 PM']],
        sources: [['Islamic Society of Sheboygan', 'https://islamic-society-of-sheboygan.minbar.one/']]
    },
    'oshkosh-mosque': {
        since: 'Building bought in 2021',
        about: 'The Friday khutbah is in English. The Sunday school teaches children from age 5, and the masjid helps with food, clothing and housing referrals.',
        jumuah: [['Prayer', '1:00 PM']],
        services: ['school', 'nikah', 'help', 'counseling', 'youth'],
        sources: [['Oshkosh Mosque', 'https://oshkoshmosque.us/services']]
    },
    'islamic-center-of-wisconsin': {
        about: 'Listed with easy parking and a wheelchair accessible prayer hall.',
        services: ['wheelchair', 'parking'],
        sources: [['Prayers Connect', 'https://prayersconnect.com/mosques/84090913-islamic-center-of-wisconsin-appleton-wisconsin-united-states']]
    },
    'wausau-mosque': {
        about: 'The prayer hall is listed as wheelchair accessible, but the wudu area and restroom may not be. A women\u2019s space may not be available, so call ahead.',
        jumuah: [['Iqamah', '1:10 PM']],
        services: ['wheelchair', 'parking'],
        sources: [['Prayers Connect', 'https://prayersconnect.com/mosques/84067719-wausau-mosque-wausau-wisconsin-united-states']]
    },
    'altoona-masjid-islamic-society-of-northern-wisconsin': {
        since: 'Registered in 1991',
        about: 'Serves the Chippewa Valley, including Eau Claire, Chippewa Falls and Menomonie. Members also speak about Islam at local schools, churches and universities.',
        services: ['school', 'adults'],
        sources: [['Islamic Society of Northern Wisconsin', 'https://www.isnwisconsin.org/']]
    }
};
