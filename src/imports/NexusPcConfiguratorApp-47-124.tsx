function Heading() {
  return (
    <div className="absolute h-[96px] left-[533px] top-[366px] w-[470px]" data-name="Heading 1">
      <p className="-translate-x-1/2 absolute font-['Inter:Bold',sans-serif] font-bold leading-[96px] left-[calc(50%-0.5px)] not-italic text-[40px] text-center text-white top-[-182px] tracking-[-2.4px]">NEXUS PC</p>
    </div>
  );
}

function Button() {
  return (
    <div className="bg-[#008080] flex-[1_0_0] h-[44px] min-h-px min-w-px relative rounded-[10px]" data-name="Button">
      <div aria-hidden="true" className="absolute border border-[#00d3f2] border-solid inset-0 pointer-events-none rounded-[10px]" />
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex items-start px-[33px] py-[13px] relative size-full">
        <p className="flex-[1_0_0] font-['Inter:Semi_Bold',sans-serif] font-semibold leading-[20px] min-h-px min-w-px not-italic relative text-[14px] text-center text-white whitespace-pre-wrap">Start Nexus</p>
      </div>
    </div>
  );
}

function Container() {
  return (
    <div className="absolute content-stretch flex gap-[16px] h-[48px] items-center left-[648px] top-[634px] w-[239.219px]" data-name="Container">
      <Button />
    </div>
  );
}

function Section() {
  return (
    <div className="h-[862px] relative shrink-0 w-full" data-name="Section">
      <Heading />
      <p className="-translate-x-1/2 absolute font-['Inter:Bold',sans-serif] font-bold leading-[96px] left-[calc(50%-330px)] not-italic text-[96px] text-center text-white top-[382px] tracking-[-2.4px]">CONNECT</p>
      <p className="-translate-x-1/2 absolute font-['Inter:Bold',sans-serif] font-bold leading-[96px] left-[calc(50%+366.5px)] not-italic text-[96px] text-center text-white top-[384px] tracking-[-2.4px]">POWER</p>
      <p className="-translate-x-1/2 absolute font-['Instrument_Serif:Italic',sans-serif] italic leading-[96px] left-[calc(50%+43px)] text-[96px] text-center text-white top-[384px] tracking-[-2.4px]">YOUR</p>
      <Container />
    </div>
  );
}

function Heading1() {
  return (
    <div className="absolute content-stretch flex h-[32px] items-start left-[64px] top-[56px] w-[1408px]" data-name="Heading 2">
      <p className="flex-[1_0_0] font-['NATS:Regular',sans-serif] leading-[32px] min-h-px min-w-px not-italic relative text-[36px] text-white whitespace-pre-wrap">How to Use NEXUS PC</p>
    </div>
  );
}

function Paragraph() {
  return (
    <div className="absolute h-[40px] left-[64px] top-[120px] w-[576px]" data-name="Paragraph">
      <p className="absolute font-['Inter:Regular',sans-serif] font-normal leading-[20px] left-0 not-italic text-[#99a1af] text-[14px] top-[-1px] w-[569px] whitespace-pre-wrap">Learn how to build your dream PC using the Nexus node-based configurator. Drag, connect, and validate components in real time.</p>
    </div>
  );
}

function Text() {
  return (
    <div className="h-[16px] relative shrink-0 w-[98.063px]" data-name="Text">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex items-start relative size-full">
        <p className="font-['Inter:Regular',sans-serif] font-normal leading-[16px] not-italic relative shrink-0 text-[#4a5565] text-[12px]">Image Placeholder</p>
      </div>
    </div>
  );
}

function Container3() {
  return (
    <div className="bg-[#1e2939] content-stretch flex h-[144px] items-center justify-center relative shrink-0 w-full" data-name="Container">
      <Text />
    </div>
  );
}

function Heading2() {
  return (
    <div className="content-stretch flex h-[20px] items-start relative shrink-0 w-full" data-name="Heading 3">
      <p className="flex-[1_0_0] font-['Inter:Semi_Bold',sans-serif] font-semibold leading-[20px] min-h-px min-w-px not-italic relative text-[14px] text-white whitespace-pre-wrap">Getting Started with Nodes</p>
    </div>
  );
}

function Paragraph1() {
  return (
    <div className="h-[78px] relative shrink-0 w-full" data-name="Paragraph">
      <p className="absolute font-['Inter:Regular',sans-serif] font-normal leading-[19.5px] left-0 not-italic text-[#6a7282] text-[12px] top-[-1px] w-[214px] whitespace-pre-wrap">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
    </div>
  );
}

function Container4() {
  return (
    <div className="h-[134px] relative shrink-0 w-full" data-name="Container">
      <div className="content-stretch flex flex-col gap-[4px] items-start pt-[16px] px-[16px] relative size-full">
        <Heading2 />
        <Paragraph1 />
      </div>
    </div>
  );
}

function Container2() {
  return (
    <div className="bg-[rgba(16,24,40,0.6)] h-[280px] relative rounded-[10px] shrink-0 w-[256px]" data-name="Container">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex flex-col items-start overflow-clip p-px relative rounded-[inherit] size-full">
        <Container3 />
        <Container4 />
      </div>
      <div aria-hidden="true" className="absolute border border-[#1e2939] border-solid inset-0 pointer-events-none rounded-[10px]" />
    </div>
  );
}

function Text1() {
  return (
    <div className="h-[16px] relative shrink-0 w-[98.063px]" data-name="Text">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex items-start relative size-full">
        <p className="font-['Inter:Regular',sans-serif] font-normal leading-[16px] not-italic relative shrink-0 text-[#4a5565] text-[12px]">Image Placeholder</p>
      </div>
    </div>
  );
}

function Container6() {
  return (
    <div className="bg-[#1e2939] content-stretch flex h-[144px] items-center justify-center relative shrink-0 w-full" data-name="Container">
      <Text1 />
    </div>
  );
}

function Heading3() {
  return (
    <div className="content-stretch flex h-[20px] items-start relative shrink-0 w-full" data-name="Heading 3">
      <p className="flex-[1_0_0] font-['Inter:Semi_Bold',sans-serif] font-semibold leading-[20px] min-h-px min-w-px not-italic relative text-[14px] text-white whitespace-pre-wrap">Adding Components</p>
    </div>
  );
}

function Paragraph2() {
  return (
    <div className="h-[78px] relative shrink-0 w-full" data-name="Paragraph">
      <p className="absolute font-['Inter:Regular',sans-serif] font-normal leading-[19.5px] left-0 not-italic text-[#6a7282] text-[12px] top-[-1px] w-[214px] whitespace-pre-wrap">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
    </div>
  );
}

function Container7() {
  return (
    <div className="h-[134px] relative shrink-0 w-full" data-name="Container">
      <div className="content-stretch flex flex-col gap-[4px] items-start pt-[16px] px-[16px] relative size-full">
        <Heading3 />
        <Paragraph2 />
      </div>
    </div>
  );
}

function Container5() {
  return (
    <div className="bg-[rgba(16,24,40,0.6)] h-[280px] relative rounded-[10px] shrink-0 w-[256px]" data-name="Container">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex flex-col items-start overflow-clip p-px relative rounded-[inherit] size-full">
        <Container6 />
        <Container7 />
      </div>
      <div aria-hidden="true" className="absolute border border-[#1e2939] border-solid inset-0 pointer-events-none rounded-[10px]" />
    </div>
  );
}

function Text2() {
  return (
    <div className="h-[16px] relative shrink-0 w-[98.063px]" data-name="Text">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex items-start relative size-full">
        <p className="font-['Inter:Regular',sans-serif] font-normal leading-[16px] not-italic relative shrink-0 text-[#4a5565] text-[12px]">Image Placeholder</p>
      </div>
    </div>
  );
}

function Container9() {
  return (
    <div className="bg-[#1e2939] content-stretch flex h-[144px] items-center justify-center relative shrink-0 w-full" data-name="Container">
      <Text2 />
    </div>
  );
}

function Heading4() {
  return (
    <div className="content-stretch flex h-[20px] items-start relative shrink-0 w-full" data-name="Heading 3">
      <p className="flex-[1_0_0] font-['Inter:Semi_Bold',sans-serif] font-semibold leading-[20px] min-h-px min-w-px not-italic relative text-[14px] text-white whitespace-pre-wrap">Connecting Parts</p>
    </div>
  );
}

function Paragraph3() {
  return (
    <div className="h-[78px] relative shrink-0 w-full" data-name="Paragraph">
      <p className="absolute font-['Inter:Regular',sans-serif] font-normal leading-[19.5px] left-0 not-italic text-[#6a7282] text-[12px] top-[-1px] w-[214px] whitespace-pre-wrap">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
    </div>
  );
}

function Container10() {
  return (
    <div className="h-[134px] relative shrink-0 w-full" data-name="Container">
      <div className="content-stretch flex flex-col gap-[4px] items-start pt-[16px] px-[16px] relative size-full">
        <Heading4 />
        <Paragraph3 />
      </div>
    </div>
  );
}

function Container8() {
  return (
    <div className="bg-[rgba(16,24,40,0.6)] h-[280px] relative rounded-[10px] shrink-0 w-[256px]" data-name="Container">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex flex-col items-start overflow-clip p-px relative rounded-[inherit] size-full">
        <Container9 />
        <Container10 />
      </div>
      <div aria-hidden="true" className="absolute border border-[#1e2939] border-solid inset-0 pointer-events-none rounded-[10px]" />
    </div>
  );
}

function Text3() {
  return (
    <div className="h-[16px] relative shrink-0 w-[98.063px]" data-name="Text">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex items-start relative size-full">
        <p className="font-['Inter:Regular',sans-serif] font-normal leading-[16px] not-italic relative shrink-0 text-[#4a5565] text-[12px]">Image Placeholder</p>
      </div>
    </div>
  );
}

function Container12() {
  return (
    <div className="bg-[#1e2939] content-stretch flex h-[144px] items-center justify-center relative shrink-0 w-full" data-name="Container">
      <Text3 />
    </div>
  );
}

function Heading5() {
  return (
    <div className="content-stretch flex h-[20px] items-start relative shrink-0 w-full" data-name="Heading 3">
      <p className="flex-[1_0_0] font-['Inter:Semi_Bold',sans-serif] font-semibold leading-[20px] min-h-px min-w-px not-italic relative text-[14px] text-white whitespace-pre-wrap">Checking Compatibility</p>
    </div>
  );
}

function Paragraph4() {
  return (
    <div className="h-[78px] relative shrink-0 w-full" data-name="Paragraph">
      <p className="absolute font-['Inter:Regular',sans-serif] font-normal leading-[19.5px] left-0 not-italic text-[#6a7282] text-[12px] top-[-1px] w-[214px] whitespace-pre-wrap">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
    </div>
  );
}

function Container13() {
  return (
    <div className="h-[134px] relative shrink-0 w-full" data-name="Container">
      <div className="content-stretch flex flex-col gap-[4px] items-start pt-[16px] px-[16px] relative size-full">
        <Heading5 />
        <Paragraph4 />
      </div>
    </div>
  );
}

function Container11() {
  return (
    <div className="bg-[rgba(16,24,40,0.6)] h-[280px] relative rounded-[10px] shrink-0 w-[256px]" data-name="Container">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex flex-col items-start overflow-clip p-px relative rounded-[inherit] size-full">
        <Container12 />
        <Container13 />
      </div>
      <div aria-hidden="true" className="absolute border border-[#1e2939] border-solid inset-0 pointer-events-none rounded-[10px]" />
    </div>
  );
}

function Text4() {
  return (
    <div className="h-[16px] relative shrink-0 w-[98.063px]" data-name="Text">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex items-start relative size-full">
        <p className="font-['Inter:Regular',sans-serif] font-normal leading-[16px] not-italic relative shrink-0 text-[#4a5565] text-[12px]">Image Placeholder</p>
      </div>
    </div>
  );
}

function Container15() {
  return (
    <div className="bg-[#1e2939] content-stretch flex h-[144px] items-center justify-center relative shrink-0 w-full" data-name="Container">
      <Text4 />
    </div>
  );
}

function Heading6() {
  return (
    <div className="content-stretch flex h-[20px] items-start relative shrink-0 w-full" data-name="Heading 3">
      <p className="flex-[1_0_0] font-['Inter:Semi_Bold',sans-serif] font-semibold leading-[20px] min-h-px min-w-px not-italic relative text-[14px] text-white whitespace-pre-wrap">Exporting Your Build</p>
    </div>
  );
}

function Paragraph5() {
  return (
    <div className="h-[78px] relative shrink-0 w-full" data-name="Paragraph">
      <p className="absolute font-['Inter:Regular',sans-serif] font-normal leading-[19.5px] left-0 not-italic text-[#6a7282] text-[12px] top-[-1px] w-[214px] whitespace-pre-wrap">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
    </div>
  );
}

function Container16() {
  return (
    <div className="h-[134px] relative shrink-0 w-full" data-name="Container">
      <div className="content-stretch flex flex-col gap-[4px] items-start pt-[16px] px-[16px] relative size-full">
        <Heading6 />
        <Paragraph5 />
      </div>
    </div>
  );
}

function Container14() {
  return (
    <div className="bg-[rgba(16,24,40,0.6)] h-[280px] relative rounded-[10px] shrink-0 w-[256px]" data-name="Container">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex flex-col items-start overflow-clip p-px relative rounded-[inherit] size-full">
        <Container15 />
        <Container16 />
      </div>
      <div aria-hidden="true" className="absolute border border-[#1e2939] border-solid inset-0 pointer-events-none rounded-[10px]" />
    </div>
  );
}

function Container1() {
  return (
    <div className="absolute content-stretch flex gap-[16px] h-[296px] items-start left-[64px] overflow-clip top-[192px] w-[1408px]" data-name="Container">
      <Container2 />
      <Container5 />
      <Container8 />
      <Container11 />
      <Container14 />
    </div>
  );
}

function Section1() {
  return (
    <div className="bg-[rgba(26,26,46,0.9)] h-[568px] relative shrink-0 w-full" data-name="Section">
      <Heading1 />
      <Paragraph />
      <Container1 />
    </div>
  );
}

function Heading7() {
  return (
    <div className="absolute content-stretch flex h-[32px] items-start left-[64px] top-[51px] w-[1408px]" data-name="Heading 2">
      <p className="flex-[1_0_0] font-['NATS:Regular',sans-serif] leading-[32px] min-h-px min-w-px not-italic relative text-[36px] text-white whitespace-pre-wrap">About Nexus PC</p>
    </div>
  );
}

function Paragraph6() {
  return (
    <div className="absolute h-[45.5px] left-[64px] top-[110px] w-[768px]" data-name="Paragraph">
      <p className="absolute font-['Inter:Regular',sans-serif] font-normal leading-[22.75px] left-0 not-italic text-[#99a1af] text-[14px] top-[-1px] w-[719px] whitespace-pre-wrap">an All in one site to build PC with big database relevant to entire world, with interactive and easy compability feature through node, and equipped with performance calculator, power estimation and price estimation (in USD)</p>
    </div>
  );
}

function Section2() {
  return (
    <div className="bg-[rgba(0,128,128,0.06)] h-[254px] relative shrink-0 w-full" data-name="Section">
      <Heading7 />
      <Paragraph6 />
    </div>
  );
}

function Container17() {
  return <div className="bg-[#008080] h-[80px] shrink-0 w-full" data-name="Container" />;
}

function Tq() {
  return (
    <div className="bg-[#0f1317] content-stretch flex flex-col h-[1763.5px] items-start overflow-clip relative shrink-0 w-full" data-name="TQ">
      <Section />
      <Section1 />
      <Section2 />
      <Container17 />
    </div>
  );
}

function Body() {
  return (
    <div className="absolute bg-[#141a21] content-stretch flex flex-col h-[862px] items-start left-0 top-0 w-[1536px]" data-name="Body">
      <Tq />
    </div>
  );
}

function Container18() {
  return <div className="absolute h-[862px] left-0 opacity-7 top-0 w-[1536px]" data-name="Container" style={{ backgroundImage: "linear-gradient(rgba(0, 128, 128, 0.4) 0.11601%, rgba(0, 0, 0, 0) 0.11601%), linear-gradient(90deg, rgba(0, 128, 128, 0.4) 0%, rgba(0, 0, 0, 0) 0%)" }} />;
}

export default function NexusPcConfiguratorApp() {
  return (
    <div className="bg-white relative size-full" data-name="Nexus PC Configurator App">
      <Body />
      <Container18 />
    </div>
  );
}