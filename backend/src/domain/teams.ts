export interface TeamProfile {
  code: string;
  name: string;
  city: string;
  players: string[];
}

/**
 * Original franchises and players. These are match-setup data, not live statistics.
 * Codes stay aligned with frontend/src/lib/teams.ts.
 */
export const TEAMS: TeamProfile[] = [
  {
    code: "HH",
    name: "Hyderabad Hawks",
    city: "Hyderabad",
    players: ["Arjun Veda", "Rehan Qureshi", "Vikram Deshpande", "Ishaan Kulkarni", "Farhan Siddiqui", "Neel Joshi", "Kabir Malhotra", "Devansh Rao", "Harsh Patel", "Imran Shaikh", "Lokesh Iyer"],
  },
  {
    code: "MT",
    name: "Mumbai Tide",
    city: "Mumbai",
    players: ["Rohan Mehta", "Aditya Nair", "Sameer Khan", "Yash Varma", "Kunal Bhatt", "Prakash Menon", "Zayan Ali", "Nikhil Reddy", "Omar Farooq", "Siddharth Jain", "Varun Shetty"],
  },
  {
    code: "BB",
    name: "Bengaluru Blaze",
    city: "Bengaluru",
    players: ["Ayaan Shah", "Tejas Gowda", "Mihir Rao", "Kartik Shetty", "Naveen Prasad", "Rahul Iyer", "Dev Patel", "Arnav Singh", "Faisal Khan", "Manoj Reddy", "Kiran Joshi"],
  },
  {
    code: "CC",
    name: "Chennai Crown",
    city: "Chennai",
    players: ["Surya Krishnan", "Hari Venkat", "Anand Pillai", "Vivek Raman", "Karthik Das", "Nithin Rao", "Arul Mehta", "Pranav Iyer", "Dinesh Kumar", "Ravi Shankar", "Mohan Lal"],
  },
  {
    code: "DR",
    name: "Delhi Ridge",
    city: "Delhi",
    players: ["Aarav Khanna", "Vihaan Kapoor", "Reyansh Gill", "Kabir Anand", "Ishaan Oberoi", "Aditya Sethi", "Vivaan Malik", "Arnav Chopra", "Shaurya Jain", "Krish Bedi", "Dev Malhotra"],
  },
  {
    code: "KC",
    name: "Kolkata Current",
    city: "Kolkata",
    players: ["Ritwik Bose", "Anirban Das", "Soham Ghosh", "Debjit Sen", "Arka Roy", "Mainak Pal", "Rudranil Dey", "Arijit Nandi", "Sayan Mitra", "Partha Kar", "Uday Banerjee"],
  },
  {
    code: "JJ",
    name: "Jaipur Jets",
    city: "Jaipur",
    players: ["Raghav Rathore", "Devendra Singh", "Yuvraj Shekhawat", "Manan Joshi", "Tanishq Rao", "Harshvardhan Lal", "Kunwar Dev", "Ansh Chauhan", "Vikrant Puri", "Naman Sharma", "Lakshya Jain"],
  },
  {
    code: "PP",
    name: "Punjab Pride",
    city: "Mohali",
    players: ["Harman Brar", "Gurveer Singh", "Jasjit Gill", "Amanpreet Sidhu", "Navjot Dhillon", "Ranjit Sandhu", "Tejpal Grewal", "Simranjeet Rai", "Arsh Bedi", "Karan Pannu", "Dilpreet Kohli"],
  },
];

export function teamByCode(code: string): TeamProfile {
  const team = TEAMS.find((item) => item.code === code);
  if (!team) throw new Error(`Unknown team code ${code}`);
  return team;
}
