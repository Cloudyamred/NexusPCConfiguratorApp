function Group() {
  return (
    <div className="absolute contents leading-[normal] left-[33px] not-italic text-white top-[107px]">
      <p className="absolute font-['Inter:Bold',sans-serif] font-bold left-[33px] text-[71.217px] top-[107px]">CONNECT</p>
      <p className="absolute font-['Inter:Bold',sans-serif] font-bold left-[80.48px] text-[71.217px] top-[293.95px]">POWER</p>
      <p className="absolute font-['Jacquarda_Bastarda_9:Regular',sans-serif] left-[62.67px] text-[94.957px] top-[175.25px]">YOUR</p>
    </div>
  );
}

export default function Frame() {
  return (
    <div className="bg-white relative size-full">
      <div className="absolute bg-[#033744] h-[548px] left-0 rounded-[40px] top-0 w-[426px]" />
      <div className="absolute bg-[#e55938] h-[45px] left-[86px] rounded-[25px] top-[431px] w-[253px]" />
      <p className="absolute font-['Inter:Bold',sans-serif] font-bold leading-[normal] left-[calc(50%-51px)] not-italic text-[20px] text-white top-[53px]">NEXUS PC</p>
      <p className="absolute font-['Inter:Bold',sans-serif] font-bold leading-[normal] left-[calc(50%-57px)] not-italic text-[20px] text-white top-[442px]">Get Started</p>
      <Group />
    </div>
  );
}