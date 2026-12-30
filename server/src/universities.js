// name|email domain (blank = domain not known yet)
const list = `University of Dhaka|du.ac.bd
University of Rajshahi|ru.ac.bd
Bangladesh Agricultural University|bau.edu.bd
BUET|buet.ac.bd
BRAC University|bracu.ac.bd
University of Chittagong|cu.ac.bd
BUTEX|butex.edu.bd
Jahangirnagar University|juniv.edu
Islamic University|iu.ac.bd
Shahjalal University of Science and Technology|sust.edu
Khulna University|ku.ac.bd
National University|nu.edu.bd
Bangladesh Open University|bou.ac.bd
Bangladesh Medical University|bmu.ac.bd
Gazipur Agricultural University|gau.edu.bd
Hajee Mohammad Danesh Science and Technology University|hstu.ac.bd
Mawlana Bhashani Science and Technology University|mbstu.ac.bd
Patuakhali Science and Technology University|pstu.ac.bd
Sher-e-Bangla Agricultural University|sau.edu.bd
CUET|cuet.ac.bd
RUET|ruet.ac.bd
KUET|kuet.ac.bd
DUET|duet.ac.bd
Noakhali Science and Technology University|nstu.edu.bd
Jagannath University|jnu.ac.bd
Comilla University|cou.ac.bd
Jatiya Kabi Kazi Nazrul Islam University|jkkniu.edu.bd
Chittagong Veterinary and Animal Sciences University|cvasu.ac.bd
Sylhet Agricultural University|sau.ac.bd
Jashore University of Science and Technology|just.edu.bd
Pabna University of Science and Technology|pust.ac.bd
Begum Rokeya University|brur.ac.bd
Bangladesh University of Professionals|bup.edu.bd
Gopalganj Science and Technology University|gstu.edu.bd
Bangladesh University of Textiles|butex.edu.bd
University of Barishal|bu.ac.bd
Rangamati Science and Technology University|rmstu.edu.bd
Bangladesh Maritime University|bmu.edu.bd
Islamic Arabic University|iau.edu.bd
Chittagong Medical University|cmu.edu.bd
Rajshahi Medical University|rmu.edu.bd
Rabindra University, Bangladesh|rub.ac.bd
University of Frontier Technology, Bangladesh|uftb.ac.bd
Netrokona University|neu.ac.bd
Khulna Agricultural University|kau.edu.bd
Jamalpur Science and Technology University|jstu.ac.bd
Sylhet Medical University|bsfmmu.edu.bd
Aviation and Aerospace University, Bangladesh|aaub.edu.bd
Chandpur Science and Technology University|cstu.ac.bd
Kishoreganj University|bsmru.ac.bd
Hobiganj Agricultural University|hau.ac.bd
Khulna Medical University|shmu.ac.bd
Kurigram Agricultural University|kuriau.edu.bd
Sunamganj Science and Technology University|sstu.ac.bd
Pirojpur Science and Technology University|prstu.ac.bd
Naogaon University|
Meherpur University|
University of Bogura|ub.ac.bd
Dhaka Central University|dcu.ac.bd
Thakurgaon University|
Lakshmipur Science and Technology University|
Narayanganj Science and Technology University|
Shariatpur Agricultural University|
North South University|northsouth.edu
Independent University, Bangladesh|iub.edu.bd
East West University|ewubd.edu
American International University-Bangladesh|aiub.edu
United International University|uiu.ac.bd
Daffodil International University|diu.edu.bd
Uttara University|uttara.ac.bd
Ahsanullah University of Science and Technology|aust.edu`.split('\n').map(l => l.split('|'));

export const detect = domain => list.find(([, d]) => d && (domain === d || domain.endsWith('.' + d)))?.[0];
export default list.map(([name]) => name).sort();
