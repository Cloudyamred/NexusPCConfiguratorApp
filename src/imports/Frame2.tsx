function Group() {
  return (
    <div className="absolute contents leading-[normal] left-[26px] not-italic text-white top-[104px]">
      <p className="absolute font-['Inter:Bold',sans-serif] font-bold left-[26px] text-[48px] top-[117px]">CONNECT</p>
      <p className="absolute font-['Inter:Bold',sans-serif] font-bold left-[486px] text-[48px] top-[117px]">POWER</p>
      <p className="absolute font-['Jacquarda_Bastarda_9:Regular',sans-serif] left-[276px] text-[64px] top-[104px]">YOUR</p>
    </div>
  );
}

export default function Frame() {
  return (
    <div className="bg-white relative size-full">
      <div className="absolute bg-[#033744] h-[312px] left-0 rounded-[40px] top-0 w-[690px]" />
      <div className="absolute bg-[#e55938] h-[45px] left-[219px] rounded-[25px] top-[226px] w-[253px]" />
      <p className="absolute font-['Inter:Bold',sans-serif] font-bold leading-[normal] left-[calc(50%-51px)] not-italic text-[20px] text-white top-[53px]">NEXUS PC</p>
      <p className="absolute font-['Inter:Bold',sans-serif] font-bold leading-[normal] left-[calc(50%-57px)] not-italic text-[20px] text-white top-[237px]">Get Started</p>
      <Group />
    </div>
  );
}