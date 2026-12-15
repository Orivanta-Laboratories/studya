import { Text, View } from "react-native";

import { Container } from "@/components/container";
import { SignIn } from "@/components/sign-in";
import { SignUp } from "@/components/sign-up";
import { RingIcon } from "@/components/studya/ui";

export default function SignInScreen() {
	return (
		<Container className="px-6 pt-20">
			<View className="mb-6 items-center gap-3">
				<RingIcon icon="lock-closed" />
				<Text className="text-foreground text-[28px] font-bold">Studya</Text>
				<Text className="text-subtle-foreground text-[13px]">
					Study like an athlete
				</Text>
			</View>
			<SignIn />
			<SignUp />
		</Container>
	);
}
